import { apiFetch } from "./client";
import type { Problem } from "../types/Problem";

export interface CollectionSummary {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  totalCount: number;
  offlineCount: number;
}

export async function getCollections(): Promise<CollectionSummary[]> {
  return apiFetch<CollectionSummary[]>("/api/collections");
}

export async function createCollection(
  name: string,
  description = ""
): Promise<CollectionSummary> {
  return apiFetch<CollectionSummary>("/api/collections", {
    method: "POST",
    body: JSON.stringify({ name, description }),
  });
}

export async function getCollectionDetails(id: number): Promise<{
  collection: CollectionSummary;
  problems: Problem[];
}> {
  return apiFetch(`/api/collections/${id}`);
}

export async function addProblemsToCollection(
  collectionId: number,
  problemIds: string[]
): Promise<void> {
  await apiFetch(`/api/collections/${collectionId}/problems`, {
    method: "POST",
    body: JSON.stringify({ problemIds }),
  });
}

export async function removeProblemFromCollection(
  collectionId: number,
  problemId: string
): Promise<void> {
  await apiFetch(
    `/api/collections/${collectionId}/problems/${encodeURIComponent(problemId)}`,
    { method: "DELETE" }
  );
}

export async function queueCollectionMissing(collectionId: number): Promise<{
  message: string;
  enqueued: number;
}> {
  return apiFetch(`/api/collections/${collectionId}/queue`, {
    method: "POST",
  });
}

export async function deleteCollection(id: number): Promise<void> {
  await apiFetch(`/api/collections/${id}`, { method: "DELETE" });
}
