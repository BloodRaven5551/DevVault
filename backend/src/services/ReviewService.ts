import { ReviewRepository } from "../repositories/ReviewRepository";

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

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function gradeToQuality(grade: ReviewGrade): number {
  switch (grade) {
    case "again":
      return 1;
    case "hard":
      return 3;
    case "good":
      return 4;
    case "easy":
      return 5;
  }
}

export function computeNextSm2(
  current: { repetitions: number; intervalDays: number; easeFactor: number },
  grade: ReviewGrade
): {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  quality: number;
  dueAt: string;
} {
  const quality = gradeToQuality(grade);
  let repetitions = current.repetitions;
  let intervalDays = current.intervalDays;
  let easeFactor = current.easeFactor;

  if (grade === "again") {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else if (grade === "hard") {
    repetitions += 1;
    intervalDays =
      repetitions === 1
        ? 1
        : repetitions === 2
          ? 3
          : Math.max(1, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, Number((easeFactor - 0.14).toFixed(2)));
  } else if (grade === "good") {
    repetitions += 1;
    intervalDays =
      repetitions === 1
        ? 3
        : repetitions === 2
          ? 7
          : Math.max(1, Math.round(intervalDays * easeFactor));
  } else {
    repetitions += 1;
    intervalDays =
      repetitions === 1
        ? 5
        : repetitions === 2
          ? 12
          : Math.max(1, Math.round(intervalDays * easeFactor * 1.3));
    easeFactor = Number((easeFactor + 0.15).toFixed(2));
  }

  const dueAt = new Date(
    Date.now() + intervalDays * 24 * 60 * 60 * 1000
  ).toISOString();

  return { repetitions, intervalDays, easeFactor, quality, dueAt };
}

export class ReviewService {
  private readonly repository = new ReviewRepository();

  async ensureEnrolled(problemId: string, initialDays = 3): Promise<void> {
    const existing = await this.repository.getByProblemId(problemId);
    if (existing) return;

    const dueAt = new Date(
      Date.now() + initialDays * 24 * 60 * 60 * 1000
    ).toISOString();

    await this.repository.upsert({
      problemId,
      repetitions: 0,
      intervalDays: initialDays,
      easeFactor: 2.5,
      dueAt,
      lastReviewedAt: new Date().toISOString(),
      lastQuality: null,
    });
  }

  async getState(): Promise<ReviewStateResponse> {
    const rows = await this.repository.listAllWithProblems();
    const nowMs = Date.now();

    const items: ReviewItem[] = rows.map((row) => ({
      problemId: row.problem_id,
      provider: row.provider,
      providerProblemId: row.provider_problem_id,
      title: row.title,
      rating: row.rating ?? undefined,
      tags: parseTags(row.tags),
      repetitions: row.repetitions,
      intervalDays: row.interval_days,
      easeFactor: row.ease_factor,
      dueAt: row.due_at,
      lastReviewedAt: row.last_reviewed_at,
      lastQuality: row.last_quality,
      isDue: new Date(row.due_at).getTime() <= nowMs,
    }));

    const due = items.filter((i) => i.isDue);
    const upcoming = items.filter((i) => !i.isDue);
    const masteredCount = items.filter((i) => i.intervalDays >= 21).length;

    return {
      due,
      upcoming,
      stats: {
        dueCount: due.length,
        scheduledCount: items.length,
        masteredCount,
      },
    };
  }

  async grade(problemId: string, grade: ReviewGrade) {
    const current = (await this.repository.getByProblemId(problemId)) ?? {
      repetitions: 0,
      intervalDays: 1,
      easeFactor: 2.5,
    };

    const next = computeNextSm2(current, grade);
    const reviewedAt = new Date().toISOString();

    await this.repository.upsert({
      problemId,
      repetitions: next.repetitions,
      intervalDays: next.intervalDays,
      easeFactor: next.easeFactor,
      dueAt: next.dueAt,
      lastReviewedAt: reviewedAt,
      lastQuality: next.quality,
    });

    const state = await this.getState();
    return {
      updated: {
        problemId,
        ...next,
        lastReviewedAt: reviewedAt,
      },
      state,
    };
  }

  async remove(problemId: string): Promise<ReviewStateResponse> {
    await this.repository.remove(problemId);
    return this.getState();
  }
}
