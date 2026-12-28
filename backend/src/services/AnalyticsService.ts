import { AnalyticsRepository } from "../repositories/AnalyticsRepository";
import { BookmarkRepository } from "../repositories/BookmarkRepository";
import { ProblemRepository } from "../repositories/ProblemRepository";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";
import type { CodeforcesProfile } from "./CodeforcesSyncService";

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

interface UnifiedSubmission {
  key: string; // provider:providerProblemId
  title: string;
  rating?: number;
  tags: string[];
  verdict: string; // Normalized AC/WA/TLE/MLE/RE/CE/OTHER
  submittedAtMs: number;
  source: "local" | "codeforces";
}

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeVerdict(verdict: string): string {
  switch (verdict.toUpperCase()) {
    case "OK":
    case "AC":
      return "AC";
    case "WRONG_ANSWER":
    case "WA":
      return "WA";
    case "TIME_LIMIT_EXCEEDED":
    case "TLE":
      return "TLE";
    case "MEMORY_LIMIT_EXCEEDED":
    case "MLE":
      return "MLE";
    case "RUNTIME_ERROR":
    case "RE":
      return "RE";
    case "COMPILATION_ERROR":
    case "CE":
      return "CE";
    default:
      return "OTHER";
  }
}

function ratingBucketLabel(rating?: number): string {
  if (rating === undefined || rating === null) return "Unrated";
  if (rating < 1000) return "<1000";
  if (rating < 1200) return "1000-1199";
  if (rating < 1400) return "1200-1399";
  if (rating < 1600) return "1400-1599";
  if (rating < 1800) return "1600-1799";
  if (rating < 2000) return "1800-1999";
  return "2000+";
}

const BUCKET_ORDER = [
  "<1000",
  "1000-1199",
  "1200-1399",
  "1400-1599",
  "1600-1799",
  "1800-1999",
  "2000+",
  "Unrated",
];

function formatUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function computeStreak(activeDaysSet: Set<string>): number {
  let streak = 0;
  const cursor = new Date();

  const today = formatUtcDay(cursor);
  if (!activeDaysSet.has(today)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (activeDaysSet.has(formatUtcDay(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
}

export class AnalyticsService {
  private readonly analyticsRepository = new AnalyticsRepository();
  private readonly problemRepository = new ProblemRepository();
  private readonly bookmarkRepository = new BookmarkRepository();
  private readonly workspaceManager = new WorkspaceManager();

  async getSnapshot(): Promise<AnalyticsSnapshot> {
    const [handle, lastSyncAt, profileRaw, problems, bookmarkedIds] =
      await Promise.all([
        this.analyticsRepository.getSetting("codeforces_handle"),
        this.analyticsRepository.getSetting("codeforces_last_sync"),
        this.analyticsRepository.getSetting("codeforces_profile"),
        this.problemRepository.getAll(),
        this.bookmarkRepository.getAllIds(),
      ]);

    let profile: CodeforcesProfile | null = null;
    if (profileRaw) {
      try {
        profile = JSON.parse(profileRaw) as CodeforcesProfile;
      } catch {
        profile = null;
      }
    }

    const externalRows = await this.analyticsRepository.getExternalSubmissions(
      handle ?? undefined
    );

    const unified: UnifiedSubmission[] = [];

    for (const row of externalRows) {
      unified.push({
        key: `${row.provider.toLowerCase()}:${row.provider_problem_id}`,
        title: row.title,
        rating: row.rating ?? undefined,
        tags: parseTags(row.tags),
        verdict: normalizeVerdict(row.verdict),
        submittedAtMs: row.submitted_at * 1000,
        source: "codeforces",
      });
    }

    let localSolved = 0;
    let offlineProblems = 0;
    const workspaceKeys = await this.workspaceManager.listExistingWorkspaceKeys();

    for (const problem of problems) {
      if (problem.statement?.trim()) {
        offlineProblems += 1;
      }

      const key = `${problem.provider.toLowerCase()}:${problem.providerProblemId}`;
      if (!workspaceKeys.has(key)) continue;

      const localSubs = await this.workspaceManager.loadSubmissions(problem);
      if (localSubs.some((s) => s.verdict === "AC")) {
        localSolved += 1;
      }

      for (const sub of localSubs) {
        const ts = new Date(sub.timestamp).getTime();
        unified.push({
          key: `${problem.provider.toLowerCase()}:${problem.providerProblemId}`,
          title: problem.title,
          rating: problem.rating,
          tags: problem.tags,
          verdict: normalizeVerdict(sub.verdict),
          submittedAtMs: Number.isNaN(ts) ? Date.now() : ts,
          source: "local",
        });
      }
    }

    // Aggregate per-problem state & verdicts
    const solvedMap = new Map<string, { rating?: number; tags: string[] }>();
    const attemptedMap = new Map<string, { rating?: number; tags: string[] }>();
    const verdictCounts = new Map<string, number>();
    const activeDaysSet = new Set<string>();
    const daySubmissions = new Map<string, number>();
    const daySolved = new Map<string, Set<string>>();

    const tagAgg = new Map<
      string,
      {
        solvedKeys: Set<string>;
        attemptedKeys: Set<string>;
        submissions: number;
        accepted: number;
        solvedRatings: number[];
      }
    >();

    let acceptedSubmissions = 0;

    for (const sub of unified) {
      verdictCounts.set(sub.verdict, (verdictCounts.get(sub.verdict) ?? 0) + 1);

      const dayKey = formatUtcDay(new Date(sub.submittedAtMs));
      activeDaysSet.add(dayKey);
      daySubmissions.set(dayKey, (daySubmissions.get(dayKey) ?? 0) + 1);

      attemptedMap.set(sub.key, { rating: sub.rating, tags: sub.tags });

      const isAc = sub.verdict === "AC";
      if (isAc) {
        acceptedSubmissions += 1;
        solvedMap.set(sub.key, { rating: sub.rating, tags: sub.tags });
        if (!daySolved.has(dayKey)) {
          daySolved.set(dayKey, new Set());
        }
        daySolved.get(dayKey)!.add(sub.key);
      }

      for (const tag of sub.tags) {
        if (!tagAgg.has(tag)) {
          tagAgg.set(tag, {
            solvedKeys: new Set(),
            attemptedKeys: new Set(),
            submissions: 0,
            accepted: 0,
            solvedRatings: [],
          });
        }
        const entry = tagAgg.get(tag)!;
        entry.attemptedKeys.add(sub.key);
        entry.submissions += 1;
        if (isAc) {
          entry.accepted += 1;
          if (!entry.solvedKeys.has(sub.key)) {
            entry.solvedKeys.add(sub.key);
            if (sub.rating !== undefined) {
              entry.solvedRatings.push(sub.rating);
            }
          }
        }
      }
    }

    // Rating distribution of unique solved problems
    const bucketCounts = new Map<string, number>();
    const solvedRatings: number[] = [];
    for (const { rating } of solvedMap.values()) {
      const label = ratingBucketLabel(rating);
      bucketCounts.set(label, (bucketCounts.get(label) ?? 0) + 1);
      if (rating !== undefined) {
        solvedRatings.push(rating);
      }
    }

    const ratingDistribution: RatingBucket[] = BUCKET_ORDER.map((label) => ({
      label,
      count: bucketCounts.get(label) ?? 0,
    }));

    const verdicts: VerdictBucket[] = Array.from(verdictCounts.entries())
      .map(([verdict, count]) => ({ verdict, count }))
      .sort((a, b) => b.count - a.count);

    // 30-day activity window
    const activityLast30: ActivityDay[] = [];
    let activeDaysLast30 = 0;
    for (let offset = 29; offset >= 0; offset--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - offset);
      const dayKey = formatUtcDay(d);
      const subs = daySubmissions.get(dayKey) ?? 0;
      if (subs > 0) activeDaysLast30 += 1;
      activityLast30.push({
        date: dayKey,
        submissions: subs,
        solved: daySolved.get(dayKey)?.size ?? 0,
      });
    }

    // Tag mastery & Bayesian-smoothed weakness score
    const globalAcRate =
      unified.length > 0 ? acceptedSubmissions / unified.length : 0.5;
    const priorWeight = 2;

    const tagStats: TagStat[] = Array.from(tagAgg.entries())
      .map(([tag, data]) => {
        const solved = data.solvedKeys.size;
        const attempted = data.attemptedKeys.size;
        const acceptanceRate =
          data.submissions > 0 ? data.accepted / data.submissions : 0;
        const solveRate = attempted > 0 ? solved / attempted : 0;
        const smoothedAc =
          (data.accepted + priorWeight * globalAcRate) /
          (data.submissions + priorWeight);
        const weaknessScore = Math.round(
          ((1 - smoothedAc) * 0.65 + (1 - solveRate) * 0.35) * 100
        );
        const avgSolvedRating =
          data.solvedRatings.length > 0
            ? Math.round(
                data.solvedRatings.reduce((sum, r) => sum + r, 0) /
                  data.solvedRatings.length
              )
            : null;

        return {
          tag,
          solved,
          attempted,
          submissions: data.submissions,
          acceptedSubmissions: data.accepted,
          acceptanceRate: Math.round(acceptanceRate * 100),
          avgSolvedRating,
          weaknessScore,
        };
      })
      .sort((a, b) => b.weaknessScore - a.weaknessScore);

    // Target rating (Zone of Proximal Development)
    let targetRating = 900;
    if (profile?.rating) {
      targetRating = Math.round(profile.rating / 100) * 100;
    } else if (solvedRatings.length > 0) {
      const sorted = [...solvedRatings].sort((a, b) => b - a).slice(0, 5);
      const avgTop = sorted.reduce((s, r) => s + r, 0) / sorted.length;
      targetRating = Math.round(avgTop / 100) * 100;
    }

    // Recommend unsolved problems from DevVault catalog
    const topWeakTags = tagStats.slice(0, 5);
    const weakTagRank = new Map(
      topWeakTags.map((t, index) => [t.tag, { stat: t, rank: index }])
    );

    const candidates = problems
      .filter(
        (p) => !solvedMap.has(`${p.provider.toLowerCase()}:${p.providerProblemId}`)
      )
      .map((problem) => {
        let score = 0;
        let matchedWeakTag: TagStat | null = null;

        for (const tag of problem.tags) {
          const entry = weakTagRank.get(tag);
          if (entry) {
            score += 35 - entry.rank * 5;
            if (!matchedWeakTag) {
              matchedWeakTag = entry.stat;
            }
          }
        }

        if (problem.rating !== undefined) {
          score += Math.max(0, 30 - Math.abs(problem.rating - targetRating) / 20);
        }

        const offlineReady = Boolean(problem.statement?.trim());
        if (offlineReady) {
          score += 10;
        }

        let reason: string;
        if (matchedWeakTag) {
          reason =
            matchedWeakTag.weaknessScore >= 40
              ? `Targets weak tag '${matchedWeakTag.tag}' (${matchedWeakTag.acceptanceRate}% AC)`
              : `Builds on '${matchedWeakTag.tag}' (${matchedWeakTag.acceptanceRate}% AC)`;
        } else if (problem.rating !== undefined) {
          reason = `Matches your target rating (~${targetRating})`;
        } else if (offlineReady) {
          reason = "Already imported for offline practice";
        } else {
          reason = "Good next problem to expand coverage";
        }

        return {
          score,
          item: {
            id: problem.id,
            provider: problem.provider,
            providerProblemId: problem.providerProblemId,
            title: problem.title,
            rating: problem.rating,
            tags: problem.tags,
            url: problem.url,
            offlineReady,
            reason,
          } satisfies RecommendedProblem,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((entry) => entry.item);

    return {
      sync: {
        handle,
        lastSyncAt,
        profile,
      },
      summary: {
        totalSolved: solvedMap.size,
        totalAttempted: attemptedMap.size,
        totalSubmissions: unified.length,
        acceptanceRate:
          unified.length > 0
            ? Math.round((acceptedSubmissions / unified.length) * 100)
            : 0,
        localSolved,
        offlineProblems,
        bookmarked: bookmarkedIds.size,
        currentStreakDays: computeStreak(activeDaysSet),
        activeDaysLast30,
        targetRating,
      },
      ratingDistribution,
      verdicts,
      activityLast30,
      tagStats,
      recommendations: candidates,
    };
  }
}
