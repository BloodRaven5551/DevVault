import { apiFetch } from "./client";
import type { Problem } from "../types/Problem";

export interface CatalogQuery {
  q?: string;
  provider?: string;
  minRating?: number;
  maxRating?: number;
  offlineOnly?: boolean;
  savedOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface CatalogStats {
  totalProblems: number;
  offlineCount: number;
  bookmarkedCount: number;
  solvedCount: number;
  providers: string[];
}

export interface CatalogResponse {
  items: Problem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: CatalogStats;
}

export async function getProblems(): Promise<Problem[]> {
  return apiFetch<Problem[]>("/api/problems");
}

export async function getCatalog(query: CatalogQuery): Promise<CatalogResponse> {
  const params = new URLSearchParams();
  if (query.q?.trim()) params.set("q", query.q.trim());
  if (query.provider && query.provider !== "all") {
    params.set("provider", query.provider);
  }
  if (query.minRating !== undefined) {
    params.set("minRating", String(query.minRating));
  }
  if (query.maxRating !== undefined) {
    params.set("maxRating", String(query.maxRating));
  }
  if (query.offlineOnly) params.set("offlineOnly", "true");
  if (query.savedOnly) params.set("savedOnly", "true");
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const qs = params.toString();
  return apiFetch<CatalogResponse>(`/api/problems/catalog${qs ? `?${qs}` : ""}`);
}

export async function refreshCatalog(): Promise<{
  message: string;
  syncedCount: number;
  syncedProviders: string[];
  failedProviders: Array<{ provider: string; error: string }>;
}> {
  return apiFetch("/api/problems/refresh", {
    method: "POST",
  });
}

export async function searchProblems(query: string): Promise<Problem[]> {
  return apiFetch<Problem[]>(
    `/api/problems/search?q=${encodeURIComponent(query)}`
  );
}

export async function getProblem(id: string): Promise<Problem> {
  return apiFetch<Problem>(`/api/problems/${encodeURIComponent(id)}`);
}
