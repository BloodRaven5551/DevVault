import { apiFetch } from "./client";

export type QueueStatus = "pending" | "downloading" | "done" | "failed";

export interface QueueItem {
  id: number;
  problemId: string;
  provider: string;
  providerProblemId: string;
  title: string;
  url: string;
  status: QueueStatus;
  error: string | null;
  attempts: number;
  createdAt: string;
  updatedAt: string;
}

export interface QueueSummary {
  pending: number;
  downloading: number;
  done: number;
  failed: number;
  total: number;
}

export interface EnqueueRequest {
  problemIds?: string[];
  savedOnly?: boolean;
  filter?: {
    q?: string;
    provider?: string;
    minRating?: number;
    maxRating?: number;
    limit?: number;
  };
}

export async function getQueue(): Promise<{
  items: QueueItem[];
  summary: QueueSummary;
}> {
  return apiFetch("/api/queue");
}

export async function enqueueProblems(request: EnqueueRequest): Promise<{
  message: string;
  enqueued: number;
  skipped: number;
  summary: QueueSummary;
}> {
  return apiFetch("/api/queue/enqueue", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function retryFailedQueue(): Promise<{ summary: QueueSummary }> {
  return apiFetch("/api/queue/retry-failed", { method: "POST" });
}

export async function resetStuckQueue(): Promise<{ summary: QueueSummary }> {
  return apiFetch("/api/queue/reset-stuck", { method: "POST" });
}

export async function clearCompletedQueue(): Promise<{
  summary: QueueSummary;
}> {
  return apiFetch("/api/queue/completed", { method: "DELETE" });
}

export async function clearAllQueue(): Promise<{ summary: QueueSummary }> {
  return apiFetch("/api/queue", { method: "DELETE" });
}

export async function removeQueueItem(
  id: number
): Promise<{ summary: QueueSummary }> {
  return apiFetch(`/api/queue/${id}`, { method: "DELETE" });
}
