import { apiFetch } from "./client";
import type { QueueSummary } from "./queue";

export interface SyncSubmissionItem {
  id: string;
  provider: string;
  providerProblemId: string;
  title: string;
  url?: string;
  submitUrl: string;
  language: string;
  lastLocalAcAt: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface SyncStatusSnapshot {
  catalog: {
    totalProblems: number;
    offlineProblems: number;
    bookmarkedProblems: number;
    providers: string[];
    lastCatalogSyncAt: string | null;
  };
  handleSync: {
    handle: string | null;
    lastHandleSyncAt: string | null;
  };
  queue: QueueSummary;
  storage: {
    databaseBytes: number;
    workspaceBytes: number;
    totalBytes: number;
  };
  submissions: {
    pendingSubmit: SyncSubmissionItem[];
    verified: SyncSubmissionItem[];
  };
}

export async function getSyncStatus(): Promise<SyncStatusSnapshot> {
  return apiFetch<SyncStatusSnapshot>("/api/sync/status");
}

export async function runSyncAll(handle?: string): Promise<{
  message: string;
  catalogSynced: number;
  handleSynced: number | null;
  warnings: string[];
  status: SyncStatusSnapshot;
}> {
  return apiFetch("/api/sync/all", {
    method: "POST",
    body: JSON.stringify(handle ? { handle } : {}),
  });
}

export async function queueSubmitHandoff(problemId: string): Promise<{
  problemId: string;
  provider: string;
  providerProblemId: string;
  submitUrl: string;
  language: string;
  code: string;
}> {
  return apiFetch(`/api/sync/submit-queue/${encodeURIComponent(problemId)}`, {
    method: "POST",
  });
}
