import { apiFetch } from "./client";

export interface CodeforcesProfile {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
}

export interface RatingBucket {
  label: string;
  count: number;
}

export interface VerdictBucket {
  verdict: string;
  count: number;
}

export interface ActivityDay {
  date: string;
  submissions: number;
  solved: number;
}

export interface TagStat {
  tag: string;
  solved: number;
  attempted: number;
  submissions: number;
  acceptedSubmissions: number;
  acceptanceRate: number;
  avgSolvedRating: number | null;
  weaknessScore: number;
}

export interface RecommendedProblem {
  id: string;
  provider: string;
  providerProblemId: string;
  title: string;
  rating?: number;
  tags: string[];
  url?: string;
  offlineReady: boolean;
  reason: string;
}

export interface AnalyticsSnapshot {
  sync: {
    handle: string | null;
    lastSyncAt: string | null;
    profile: CodeforcesProfile | null;
  };
  summary: {
    totalSolved: number;
    totalAttempted: number;
    totalSubmissions: number;
    acceptanceRate: number;
    localSolved: number;
    offlineProblems: number;
    bookmarked: number;
    currentStreakDays: number;
    activeDaysLast30: number;
    targetRating: number;
  };
  ratingDistribution: RatingBucket[];
  verdicts: VerdictBucket[];
  activityLast30: ActivityDay[];
  tagStats: TagStat[];
  recommendations: RecommendedProblem[];
}

export async function getAnalytics(): Promise<AnalyticsSnapshot> {
  return apiFetch<AnalyticsSnapshot>("/api/analytics");
}

export async function syncCodeforcesHandle(handle: string): Promise<{
  message: string;
  syncedCount: number;
  analytics: AnalyticsSnapshot;
}> {
  return apiFetch("/api/analytics/sync", {
    method: "POST",
    body: JSON.stringify({ handle }),
  });
}
