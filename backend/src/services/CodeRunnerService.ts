import { execFile, spawn } from "child_process";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { getLanguageConfig } from "../config/languages";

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

function runCompile(
  command: string,
  args: string[]
): Promise<{ ok: boolean; error?: string; notFound?: boolean }> {
  return new Promise((resolve) => {
    execFile(
      command,
      args,
      { timeout: 30000, maxBuffer: MAX_OUTPUT_BYTES },
      (error, stdout, stderr) => {
        if (!error) {
          resolve({ ok: true });
          return;
        }

        const errWithCode = error as NodeJS.ErrnoException;
        if (errWithCode.code === "ENOENT") {
          resolve({
            ok: false,
            notFound: true,
            error: `Compiler '${command}' not found in PATH.`,
          });
          return;
        }

        resolve({
          ok: false,
          error: (stderr || stdout || error.message || "Compilation failed.").trim(),
        });
      }
    );
  });
}

function executeCommand(
  command: string,
  args: string[],
  input: string,
  timeoutMs: number
): Promise<{
  stdout: string;
  stderr: string;
  timeMs: number;
  timedOut: boolean;
  exitCode: number | null;
  notFound: boolean;
}> {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"] });

    let stdout = "";
    let stderr = "";
    let outputBytes = 0;
    let timedOut = false;
    let notFound = false;
    let settled = false;

    const finish = (exitCode: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const elapsedNs = process.hrtime.bigint() - start;
      const timeMs = Math.round(Number(elapsedNs) / 1e6);
      resolve({ stdout, stderr, timeMs, timedOut, exitCode, notFound });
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
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        notFound = true;
        stderr = `Runtime '${command}' not found in PATH.`;
      } else {
        stderr += err.message;
      }
      finish(1);
    });

    child.on("close", (code) => {
      finish(code);
    });

    child.stdin.on("error", () => {
      // Process exited before consuming stdin
    });

    if (input) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}

export class CodeRunnerService {
  async run(
    languageId: string,
    sourcePath: string,
    testCases: TestCaseInput[],
    requestedTimeoutMs?: number
  ): Promise<RunCodeResponse> {
    const config = getLanguageConfig(languageId);
    const timeoutMs = Math.min(
      Math.max(requestedTimeoutMs ?? DEFAULT_TIMEOUT_MS, 500),
      MAX_TIMEOUT_MS
    );

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "devvault-run-"));
    let binaryPath: string | null = null;

    try {
      if (config.compile) {
        const spec = config.compile(sourcePath, tempDir);
        const compileResult = await runCompile(spec.command, spec.args);
        if (!compileResult.ok) {
          return {
            status: compileResult.notFound ? "COMPILER_NOT_FOUND" : "CE",
            compileError: compileResult.notFound
              ? `${compileResult.error} ${config.installHint}`
              : compileResult.error,
            results: [],
          };
        }
        binaryPath = spec.binaryPath;
      }

      const runSpec = config.run(sourcePath, binaryPath, tempDir);
      const results: TestCaseResult[] = [];

      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        const exec = await executeCommand(
          runSpec.command,
          runSpec.args,
          testCase.input,
          timeoutMs
        );

        if (exec.notFound) {
          return {
            status: "COMPILER_NOT_FOUND",
            compileError: `${exec.stderr} ${config.installHint}`,
            results: [],
          };
        }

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

      return {
        status: "OK",
        results,
      };
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
