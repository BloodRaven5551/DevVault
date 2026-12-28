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

export interface BuiltInPackTemplate {
  id: string;
  name: string;
  description: string;
  targetCount: number;
  badge: string;
}

export async function getCollections(): Promise<CollectionSummary[]> {
  return apiFetch<CollectionSummary[]>("/api/collections");
}

export async function getBuiltInTemplates(): Promise<BuiltInPackTemplate[]> {
  return apiFetch<BuiltInPackTemplate[]>("/api/collections/templates");
}

export async function installBuiltInTemplate(templateId: string): Promise<{
  message: string;
  collection: CollectionSummary;
  addedCount: number;
}> {
  return apiFetch(
    `/api/collections/templates/${encodeURIComponent(templateId)}/install`,
    { method: "POST" }
  );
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

export async function addFilterToCollection(
  collectionId: number,
  filter: {
    q?: string;
    provider?: string;
    minRating?: number;
    maxRating?: number;
    offlineOnly?: boolean;
    savedOnly?: boolean;
    limit?: number;
  }
): Promise<{ message: string; addedCount: number }> {
  return apiFetch(`/api/collections/${collectionId}/from-filter`, {
    method: "POST",
    body: JSON.stringify(filter),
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
