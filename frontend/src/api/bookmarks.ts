import { apiFetch } from "./client";

export async function addBookmark(problemId: string): Promise<void> {
  await apiFetch(`/api/bookmarks/${encodeURIComponent(problemId)}`, {
    method: "POST",
  });
}

export async function removeBookmark(problemId: string): Promise<void> {
  await apiFetch(`/api/bookmarks/${encodeURIComponent(problemId)}`, {
    method: "DELETE",
  });
}
