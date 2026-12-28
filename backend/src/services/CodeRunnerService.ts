import { execFile, spawn } from "child_process";
import fs from "fs/promises";
import os from "os";
import path from "path";

export type TestVerdict = "AC" | "WA" | "TLE" | "RE" | "DONE";

export interface TestCaseInput {
  input: string;
  expected?: string;
}

export interface TestCaseResult {
  index: number;
  input: string;
  expected?: string;
  output: string;
  stderr: string;
  timeMs: number;
  verdict: TestVerdict;
}

export interface RunCodeResponse {
  status: "OK" | "CE" | "COMPILER_NOT_FOUND";
  compileError?: string;
  results: TestCaseResult[];
}

const MAX_OUTPUT_BYTES = 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 3000;
const MAX_TIMEOUT_MS = 10000;

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();
}

function compileCpp(
  sourcePath: string,
  binaryPath: string
): Promise<{ ok: boolean; error?: string; notFound?: boolean }> {
  return new Promise((resolve) => {
    execFile(
      "g++",
      ["-std=c++20", "-O2", "-pipe", sourcePath, "-o", binaryPath],
      { timeout: 20000, maxBuffer: MAX_OUTPUT_BYTES },
      (error, _stdout, stderr) => {
        if (!error) {
          resolve({ ok: true });
          return;
        }

        const errWithCode = error as NodeJS.ErrnoException;
        if (errWithCode.code === "ENOENT") {
          resolve({
            ok: false,
            notFound: true,
            error: "g++ compiler not found in PATH.",
          });
          return;
        }

        resolve({
          ok: false,
          error: (stderr || error.message || "Compilation failed.").trim(),
        });
      }
    );
  });
}

function executeBinary(
  binaryPath: string,
  input: string,
  timeoutMs: number
): Promise<{
  stdout: string;
  stderr: string;
  timeMs: number;
  timedOut: boolean;
  exitCode: number | null;
}> {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    const child = spawn(binaryPath, [], { stdio: ["pipe", "pipe", "pipe"] });

    let stdout = "";
    let stderr = "";
    let outputBytes = 0;
    let timedOut = false;
    let settled = false;

    const finish = (exitCode: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const elapsedNs = process.hrtime.bigint() - start;
      const timeMs = Math.round(Number(elapsedNs) / 1e6);
      resolve({ stdout, stderr, timeMs, timedOut, exitCode });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
      finish(null);
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      outputBytes += chunk.length;
      if (outputBytes <= MAX_OUTPUT_BYTES) {
        stdout += chunk.toString("utf8");
      } else if (!timedOut) {
        stderr += "\n[Output truncated: exceeded 1MB limit]";
        child.kill("SIGKILL");
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString("utf8");
      }
    });

    child.on("error", (err) => {
      stderr += err.message;
      finish(1);
    });

    child.on("close", (code) => {
      finish(code);
    });

    child.stdin.on("error", () => {
      // Process exited before reading all input
    });

    if (input) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}

export class CodeRunnerService {
  async runCpp(
    sourcePath: string,
    testCases: TestCaseInput[],
    requestedTimeoutMs?: number
  ): Promise<RunCodeResponse> {
    const timeoutMs = Math.min(
      Math.max(requestedTimeoutMs ?? DEFAULT_TIMEOUT_MS, 500),
      MAX_TIMEOUT_MS
    );

    const exeExt = process.platform === "win32" ? ".exe" : "";
    const binaryName = `devvault-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}${exeExt}`;
    const binaryPath = path.join(os.tmpdir(), binaryName);

    const compileResult = await compileCpp(sourcePath, binaryPath);

    if (!compileResult.ok) {
      return {
        status: compileResult.notFound ? "COMPILER_NOT_FOUND" : "CE",
        compileError: compileResult.error,
        results: [],
      };
    }

    const results: TestCaseResult[] = [];

    try {
      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        const exec = await executeBinary(binaryPath, testCase.input, timeoutMs);

        let verdict: TestVerdict;
        if (exec.timedOut) {
          verdict = "TLE";
        } else if (exec.exitCode !== 0) {
          verdict = "RE";
        } else if (testCase.expected !== undefined) {
          verdict =
            normalizeOutput(exec.stdout) === normalizeOutput(testCase.expected)
              ? "AC"
              : "WA";
        } else {
          verdict = "DONE";
        }

        results.push({
          index: i + 1,
          input: testCase.input,
          expected: testCase.expected,
          output: exec.stdout,
          stderr: exec.stderr,
          timeMs: exec.timeMs,
          verdict,
        });
      }
    } finally {
      await fs.rm(binaryPath, { force: true }).catch(() => {});
    }

    return {
      status: "OK",
      results,
    };
  }
}
