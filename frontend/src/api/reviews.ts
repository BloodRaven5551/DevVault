import { apiFetch } from "./client";

export type ReviewGrade = "again" | "hard" | "good" | "easy";

export interface ReviewItem {
  problemId: string;
  provider: string;
  providerProblemId: string;
  title: string;
  rating?: number;
  tags: string[];
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: string;
  lastReviewedAt: string | null;
  lastQuality: number | null;
  isDue: boolean;
}

export interface ReviewStateResponse {
  due: ReviewItem[];
  upcoming: ReviewItem[];
  stats: {
    dueCount: number;
    scheduledCount: number;
    masteredCount: number;
  };
}

export async function getReviews(): Promise<ReviewStateResponse> {
  return apiFetch<ReviewStateResponse>("/api/reviews");
}

export async function gradeReview(
  problemId: string,
  grade: ReviewGrade
): Promise<{ state: ReviewStateResponse; updated: { intervalDays: number; dueAt: string } }> {
  return apiFetch(`/api/reviews/${encodeURIComponent(problemId)}/grade`, {
    method: "POST",
    body: JSON.stringify({ grade }),
  });
}

export async function removeReview(
  problemId: string
): Promise<ReviewStateResponse> {
  return apiFetch(`/api/reviews/${encodeURIComponent(problemId)}`, {
    method: "DELETE",
  });
}
