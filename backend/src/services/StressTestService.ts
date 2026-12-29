import { execFile, spawn } from "child_process";
import fs from "fs/promises";
import os from "os";
import path from "path";

import { getLanguageConfig } from "../config/languages";
import { ProblemRepository } from "../repositories/ProblemRepository";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";

export interface StressTestRequest {
  code?: string;
  language?: string;
  bruteCode: string;
  generatorCode: string;
  iterations?: number;
}

export interface StressTestResponse {
  status: "PASS" | "FAIL" | "CE" | "ERROR";
  iterationsRun: number;
  maxIterations: number;
  timeMs: number;
  counterexample?: {
    input: string;
    expected: string;
    actual: string;
    iteration: number;
  };
  error?: string;
}

export const DEFAULT_BRUTE_CODE = `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Write a simple slow brute-force solution here
    return 0;
}
`;

export const DEFAULT_GENERATOR_CODE = `import random

# Print one random test case to stdout
n = random.randint(1, 8)
print(n)
arr = [random.randint(1, 10) for _ in range(n)]
print(*arr)
`;

const MAX_OUTPUT = 256 * 1024;
const STRESS_BRUTE_FILE = "brute.cpp";
const STRESS_GEN_FILE = "gen.py";

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();
}

function compileCommand(
  command: string,
  args: string[]
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    execFile(
      command,
      args,
      { timeout: 25000, maxBuffer: MAX_OUTPUT },
      (err, stdout, stderr) => {
        if (!err) {
          resolve({ ok: true });
          return;
        }
        resolve({
          ok: false,
          error: (stderr || stdout || err.message || "Compilation failed.").trim(),
        });
      }
    );
  });
}

function runCommand(
  command: string,
  args: string[],
  stdinText: string,
  timeoutMs = 2000
): Promise<{ ok: boolean; stdout: string; stderr: string; timedOut: boolean }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;

    const finish = (code: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        ok: !timedOut && code === 0,
        stdout,
        stderr,
        timedOut,
      });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
      finish(null);
    }, timeoutMs);

    child.stdout.on("data", (c: Buffer) => {
      if (stdout.length < MAX_OUTPUT) stdout += c.toString("utf8");
    });
    child.stderr.on("data", (c: Buffer) => {
      if (stderr.length < MAX_OUTPUT) stderr += c.toString("utf8");
    });
    child.on("error", (err) => {
      stderr += err.message;
      finish(1);
    });
    child.on("close", (code) => finish(code));
    child.stdin.on("error", () => {});
    if (stdinText) child.stdin.write(stdinText);
    child.stdin.end();
  });
}

export class StressTestService {
  private readonly problemRepository = new ProblemRepository();
  private readonly workspaceManager = new WorkspaceManager();

  async loadStressFiles(problemId: string): Promise<{
    bruteCode: string;
    generatorCode: string;
  } | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) return null;

    await this.workspaceManager.ensureWorkspace(problem);
    const dir = this.workspaceManager.getWorkspacePath(problem);
    const brutePath = path.join(dir, STRESS_BRUTE_FILE);
    const genPath = path.join(dir, STRESS_GEN_FILE);

    const readOrDefault = async (filePath: string, fallback: string) => {
      try {
        return await fs.readFile(filePath, "utf8");
      } catch {
        return fallback;
      }
    };

    const [bruteCode, generatorCode] = await Promise.all([
      readOrDefault(brutePath, DEFAULT_BRUTE_CODE),
      readOrDefault(genPath, DEFAULT_GENERATOR_CODE),
    ]);

    return { bruteCode, generatorCode };
  }

  async runStressTest(
    problemId: string,
    request: StressTestRequest
  ): Promise<StressTestResponse | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) return null;

    const start = Date.now();
    const maxIterations = Math.min(Math.max(request.iterations ?? 50, 1), 200);
    const config = getLanguageConfig(request.language);

    if (typeof request.code === "string") {
      await this.workspaceManager.saveSolution(problem, request.code, config.id);
    } else {
      await this.workspaceManager.ensureWorkspace(problem);
    }

    const dir = this.workspaceManager.getWorkspacePath(problem);
    const brutePath = path.join(dir, STRESS_BRUTE_FILE);
    const genPath = path.join(dir, STRESS_GEN_FILE);
    await Promise.all([
      fs.writeFile(brutePath, request.bruteCode, "utf8"),
      fs.writeFile(genPath, request.generatorCode, "utf8"),
    ]);

    const mainSourcePath = this.workspaceManager.getSolutionPath(
      problem,
      config.id
    );
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "devvault-stress-"));
    const exe = process.platform === "win32" ? ".exe" : "";

    try {
      // Compile main solution if compiled language
      let mainBinary: string | null = null;
      if (config.compile) {
        const mainOutDir = path.join(tempDir, "main");
        await fs.mkdir(mainOutDir, { recursive: true });
        const spec = config.compile(mainSourcePath, mainOutDir);
        const res = await compileCommand(spec.command, spec.args);
        if (!res.ok) {
          return {
            status: "CE",
            iterationsRun: 0,
            maxIterations,
            timeMs: Date.now() - start,
            error: `Main solution compile error:\n${res.error}`,
          };
        }
        mainBinary = spec.binaryPath;
      }

      // Compile brute force C++20 solution
      const bruteBin = path.join(tempDir, `brute${exe}`);
      const bruteRes = await compileCommand("g++", [
        "-std=c++20",
        "-O2",
        "-pipe",
        brutePath,
        "-o",
        bruteBin,
      ]);
      if (!bruteRes.ok) {
        return {
          status: "CE",
          iterationsRun: 0,
          maxIterations,
          timeMs: Date.now() - start,
          error: `Brute solution compile error:\n${bruteRes.error}`,
        };
      }

      const mainRunSpec = config.run(
        mainSourcePath,
        mainBinary,
        path.join(tempDir, "main")
      );

      for (let i = 1; i <= maxIterations; i++) {
        const gen = await runCommand("python", [genPath], "", 2000);
        if (!gen.ok) {
          return {
            status: "ERROR",
            iterationsRun: i,
            maxIterations,
            timeMs: Date.now() - start,
            error: gen.timedOut
              ? `Generator timed out on test #${i}.`
              : `Generator failed on test #${i}:\n${gen.stderr || "non-zero exit"}`,
          };
        }

        const testInput = gen.stdout;
        const [expectedRun, actualRun] = await Promise.all([
          runCommand(bruteBin, [], testInput, 2000),
          runCommand(mainRunSpec.command, mainRunSpec.args, testInput, 2000),
        ]);

        if (!expectedRun.ok) {
          return {
            status: "ERROR",
            iterationsRun: i,
            maxIterations,
            timeMs: Date.now() - start,
            error: expectedRun.timedOut
              ? `Brute solution timed out on test #${i}.`
              : `Brute runtime error on test #${i}:\n${expectedRun.stderr}`,
          };
        }

        if (!actualRun.ok) {
          return {
            status: "FAIL",
            iterationsRun: i,
            maxIterations,
            timeMs: Date.now() - start,
            counterexample: {
              input: testInput.trimEnd(),
              expected: expectedRun.stdout.trimEnd(),
              actual: actualRun.timedOut
                ? "[TLE]"
                : `[RE] ${actualRun.stderr || actualRun.stdout}`.trim(),
              iteration: i,
            },
          };
        }

        if (
          normalizeOutput(actualRun.stdout) !==
          normalizeOutput(expectedRun.stdout)
        ) {
          return {
            status: "FAIL",
            iterationsRun: i,
            maxIterations,
            timeMs: Date.now() - start,
            counterexample: {
              input: testInput.trimEnd(),
              expected: expectedRun.stdout.trimEnd(),
              actual: actualRun.stdout.trimEnd(),
              iteration: i,
            },
          };
        }
      }

      return {
        status: "PASS",
        iterationsRun: maxIterations,
        maxIterations,
        timeMs: Date.now() - start,
      };
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
