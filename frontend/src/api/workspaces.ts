import { apiFetch } from "./client";

export type TestVerdict = "AC" | "WA" | "TLE" | "RE" | "DONE";

export interface WorkspaceMetadata {
  createdAt: string;
  lastOpened: string;
  lastEdited: string;
  language: string;
  bookmarked: boolean;
  favorite: boolean;
  version: number;
}

export interface WorkspacePayload {
  problemId: string;
  code: string;
  language: string;
  metadata: WorkspaceMetadata;
  notes: unknown;
  submissions: unknown[];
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

export async function getWorkspace(problemId: string): Promise<WorkspacePayload> {
  return apiFetch<WorkspacePayload>(
    `/api/workspaces/${encodeURIComponent(problemId)}`
  );
}

export async function saveSolution(
  problemId: string,
  code: string,
  language = "cpp"
): Promise<{ message: string; metadata: WorkspaceMetadata }> {
  return apiFetch(`/api/workspaces/${encodeURIComponent(problemId)}/solution`, {
    method: "PUT",
    body: JSON.stringify({ code, language }),
  });
}

export async function runSolution(
  problemId: string,
  payload: {
    code: string;
    mode: "samples" | "custom";
    customInput?: string;
  }
): Promise<RunCodeResponse> {
  return apiFetch<RunCodeResponse>(
    `/api/workspaces/${encodeURIComponent(problemId)}/run`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}
