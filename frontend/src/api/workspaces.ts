import { apiFetch } from "./client";

export type TestVerdict = "AC" | "WA" | "TLE" | "RE" | "DONE";
export type SubmissionVerdict = "AC" | "WA" | "TLE" | "RE" | "CE";

export interface LanguageInfo {
  id: string;
  label: string;
  monacoLanguage: string;
  filename: string;
  installed: boolean;
  installHint: string;
}

export interface WorkspaceMetadata {
  createdAt: string;
  lastOpened: string;
  lastEdited: string;
  language: string;
  bookmarked: boolean;
  favorite: boolean;
  version: number;
}

export interface WorkspaceNotes {
  user: string;
  insights: string[];
}

export interface SubmissionRecord {
  id: string;
  timestamp: string;
  language: string;
  verdict: SubmissionVerdict;
  passedCount: number;
  totalCount: number;
  maxTimeMs: number;
}

export interface WorkspaceStatus {
  solved: boolean;
  attempted: boolean;
}

export interface WorkspacePayload {
  problemId: string;
  code: string;
  language: string;
  filename: string;
  monacoLanguage: string;
  metadata: WorkspaceMetadata;
  notes: WorkspaceNotes;
  submissions: SubmissionRecord[];
  status: WorkspaceStatus;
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
  submission?: SubmissionRecord;
  submissions?: SubmissionRecord[];
}

export async function getLanguages(): Promise<LanguageInfo[]> {
  return apiFetch<LanguageInfo[]>("/api/workspaces/languages");
}

export async function getWorkspace(
  problemId: string,
  language?: string
): Promise<WorkspacePayload> {
  const qs = language ? `?language=${encodeURIComponent(language)}` : "";
  return apiFetch<WorkspacePayload>(
    `/api/workspaces/${encodeURIComponent(problemId)}${qs}`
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

export async function saveNotes(
  problemId: string,
  notes: WorkspaceNotes
): Promise<{ message: string; notes: WorkspaceNotes }> {
  return apiFetch(`/api/workspaces/${encodeURIComponent(problemId)}/notes`, {
    method: "PUT",
    body: JSON.stringify(notes),
  });
}

export async function runSolution(
  problemId: string,
  payload: {
    code: string;
    language: string;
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

export interface StressTestFiles {
  bruteCode: string;
  generatorCode: string;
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

export async function getStressFiles(
  problemId: string
): Promise<StressTestFiles> {
  return apiFetch<StressTestFiles>(
    `/api/workspaces/${encodeURIComponent(problemId)}/stress-files`
  );
}

export async function runStressTest(
  problemId: string,
  payload: {
    code: string;
    language: string;
    bruteCode: string;
    generatorCode: string;
    iterations: number;
  }
): Promise<StressTestResponse> {
  return apiFetch<StressTestResponse>(
    `/api/workspaces/${encodeURIComponent(problemId)}/stress`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export interface LintFinding {
  id: string;
  severity: "error" | "warn" | "info";
  line: number;
  title: string;
  suggestion: string;
}

export interface LintReport {
  language: string;
  estimatedComplexity: string;
  maxLoopDepth: number;
  hasSorting: boolean;
  lineCount: number;
  findings: LintFinding[];
}

export async function lintSolution(
  problemId: string,
  payload: { code: string; language: string }
): Promise<LintReport> {
  return apiFetch<LintReport>(
    `/api/workspaces/${encodeURIComponent(problemId)}/lint`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export type HintLevel = "nudge" | "approach" | "edge_case";

export interface HintResponse {
  level: HintLevel;
  source: "ollama" | "offline-heuristics";
  model?: string;
  hint: string;
}

export interface HintEngineStatus {
  available: boolean;
  model?: string;
  url: string;
}

export async function getHintStatus(): Promise<HintEngineStatus> {
  return apiFetch<HintEngineStatus>("/api/workspaces/hint-status");
}

export async function requestHint(
  problemId: string,
  payload: { level: HintLevel; code?: string; language?: string }
): Promise<HintResponse> {
  return apiFetch<HintResponse>(
    `/api/workspaces/${encodeURIComponent(problemId)}/hint`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}
