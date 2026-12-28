import { ProblemRepository } from "../repositories/ProblemRepository";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";
import type { WorkspaceMetadata } from "../workspace/types/WorkspaceMetadata";
import {
  CodeRunnerService,
  type RunCodeResponse,
  type TestCaseInput,
} from "./CodeRunnerService";

export interface WorkspacePayload {
  problemId: string;
  code: string;
  language: string;
  metadata: WorkspaceMetadata;
  notes: unknown;
  submissions: unknown[];
}

export class WorkspaceService {
  private readonly problemRepository = new ProblemRepository();
  private readonly workspaceManager = new WorkspaceManager();
  private readonly codeRunner = new CodeRunnerService();

  async getWorkspace(problemId: string): Promise<WorkspacePayload | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) {
      return null;
    }

    await this.workspaceManager.ensureWorkspace(problem);

    const [code, metadata, notes, submissions] = await Promise.all([
      this.workspaceManager.loadSolution(problem),
      this.workspaceManager.loadMetadata(problem),
      this.workspaceManager.loadNotes(problem),
      this.workspaceManager.loadSubmissions(problem),
    ]);

    const updatedMetadata: WorkspaceMetadata = {
      ...metadata,
      lastOpened: new Date().toISOString(),
    };
    await this.workspaceManager.saveMetadata(problem, updatedMetadata);

    return {
      problemId: problem.id,
      code,
      language: updatedMetadata.language,
      metadata: updatedMetadata,
      notes,
      submissions,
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

  async runSolution(
    problemId: string,
    options: {
      code?: string;
      mode: "samples" | "custom";
      customInput?: string;
      timeoutMs?: number;
    }
  ): Promise<RunCodeResponse | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) {
      return null;
    }

    if (typeof options.code === "string") {
      await this.workspaceManager.saveSolution(problem, options.code, "cpp");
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

    const solutionPath = this.workspaceManager.getSolutionPath(problem);
    return this.codeRunner.runCpp(solutionPath, testCases, options.timeoutMs);
  }
}
