import {
  getLanguageConfig,
  listLanguagesWithAvailability,
  type LanguageInfo,
} from "../config/languages";
import { ProblemRepository } from "../repositories/ProblemRepository";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";
import type {
  SubmissionRecord,
  SubmissionVerdict,
  WorkspaceNotes,
} from "../workspace/types/WorkspaceFiles";
import type { WorkspaceMetadata } from "../workspace/types/WorkspaceMetadata";
import {
  CodeRunnerService,
  type RunCodeResponse,
  type TestCaseInput,
} from "./CodeRunnerService";
import { ReviewService } from "./ReviewService";

export interface WorkspacePayload {
  problemId: string;
  code: string;
  language: string;
  filename: string;
  monacoLanguage: string;
  metadata: WorkspaceMetadata;
  notes: WorkspaceNotes;
  submissions: SubmissionRecord[];
  status: {
    solved: boolean;
    attempted: boolean;
  };
}

export interface RunSolutionResponse extends RunCodeResponse {
  submission?: SubmissionRecord;
  submissions?: SubmissionRecord[];
}

function summarizeVerdict(result: RunCodeResponse): SubmissionVerdict {
  if (result.status === "CE") {
    return "CE";
  }

  for (const priority of ["TLE", "RE", "WA"] as const) {
    if (result.results.some((r) => r.verdict === priority)) {
      return priority;
    }
  }

  return "AC";
}

export class WorkspaceService {
  private readonly problemRepository = new ProblemRepository();
  private readonly workspaceManager = new WorkspaceManager();
  private readonly codeRunner = new CodeRunnerService();
  private readonly reviewService = new ReviewService();

  async listLanguages(): Promise<LanguageInfo[]> {
    return listLanguagesWithAvailability();
  }

  async getWorkspace(
    problemId: string,
    requestedLanguage?: string
  ): Promise<WorkspacePayload | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) {
      return null;
    }

    await this.workspaceManager.ensureWorkspace(problem);

    const [metadata, notes, submissions, status] = await Promise.all([
      this.workspaceManager.loadMetadata(problem),
      this.workspaceManager.loadNotes(problem),
      this.workspaceManager.loadSubmissions(problem),
      this.workspaceManager.getStatus(problem),
    ]);

    const config = getLanguageConfig(requestedLanguage || metadata.language);
    const code = await this.workspaceManager.loadSolution(problem, config.id);

    const updatedMetadata: WorkspaceMetadata = {
      ...metadata,
      language: config.id,
      lastOpened: new Date().toISOString(),
    };
    await this.workspaceManager.saveMetadata(problem, updatedMetadata);

    return {
      problemId: problem.id,
      code,
      language: config.id,
      filename: config.filename,
      monacoLanguage: config.monacoLanguage,
      metadata: updatedMetadata,
      notes,
      submissions,
      status,
    };
  }

  async saveSolution(
    problemId: string,
    code: string,
    language?: string
  ): Promise<WorkspaceMetadata | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) {
      return null;
    }

    return this.workspaceManager.saveSolution(problem, code, language);
  }

  async saveNotes(
    problemId: string,
    notes: WorkspaceNotes
  ): Promise<WorkspaceNotes | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) {
      return null;
    }

    return this.workspaceManager.saveNotes(problem, notes);
  }

  async runSolution(
    problemId: string,
    options: {
      code?: string;
      language?: string;
      mode: "samples" | "custom";
      customInput?: string;
      timeoutMs?: number;
    }
  ): Promise<RunSolutionResponse | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) {
      return null;
    }

    const metadata = await this.workspaceManager.loadMetadata(problem);
    const config = getLanguageConfig(options.language || metadata.language);

    if (typeof options.code === "string") {
      await this.workspaceManager.saveSolution(problem, options.code, config.id);
    } else {
      await this.workspaceManager.ensureWorkspace(problem);
    }

    let testCases: TestCaseInput[];
    if (options.mode === "custom") {
      testCases = [{ input: options.customInput ?? "" }];
    } else {
      testCases = problem.examples.map((example) => ({
        input: example.input,
        expected: example.output,
      }));
    }

    if (testCases.length === 0) {
      return {
        status: "OK",
        results: [],
      };
    }

    const solutionPath = this.workspaceManager.getSolutionPath(
      problem,
      config.id
    );
    const runResult = await this.codeRunner.run(
      config.id,
      solutionPath,
      testCases,
      options.timeoutMs
    );

    if (
      options.mode === "samples" &&
      runResult.status !== "COMPILER_NOT_FOUND"
    ) {
      const passedCount = runResult.results.filter(
        (r) => r.verdict === "AC"
      ).length;
      const maxTimeMs = runResult.results.reduce(
        (max, r) => Math.max(max, r.timeMs),
        0
      );

      const submission: SubmissionRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        language: config.id,
        verdict: summarizeVerdict(runResult),
        passedCount,
        totalCount: testCases.length,
        maxTimeMs,
      };

      const submissions = await this.workspaceManager.appendSubmission(
        problem,
        submission
      );

      if (submission.verdict === "AC") {
        await this.reviewService.ensureEnrolled(problem.id, 3).catch(() => {});
      }

      return {
        ...runResult,
        submission,
        submissions,
      };
    }

    return runResult;
  }
}
