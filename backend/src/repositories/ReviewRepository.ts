import * as sqlite from "../database/sqlite";

export interface ReviewRow {
  problem_id: string;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  due_at: string;
  last_reviewed_at: string | null;
  last_quality: number | null;
  provider: string;
  provider_problem_id: string;
  title: string;
  rating: number | null;
  tags: string | null;
}

export class ReviewRepository {
  async getByProblemId(problemId: string): Promise<{
    problemId: string;
    repetitions: number;
    intervalDays: number;
    easeFactor: number;
    dueAt: string;
    lastReviewedAt: string | null;
    lastQuality: number | null;
  } | null> {
    const row = await sqlite.get<any>(
      `SELECT * FROM review_schedule WHERE problem_id = ?`,
      [problemId]
    );
    if (!row) return null;
    return {
      problemId: row.problem_id,
      repetitions: row.repetitions,
      intervalDays: row.interval_days,
      easeFactor: row.ease_factor,
      dueAt: row.due_at,
      lastReviewedAt: row.last_reviewed_at ?? null,
      lastQuality: row.last_quality ?? null,
    };
  }

  async upsert(entry: {
    problemId: string;
    repetitions: number;
    intervalDays: number;
    easeFactor: number;
    dueAt: string;
    lastReviewedAt: string | null;
    lastQuality: number | null;
  }): Promise<void> {
    await sqlite.run(
      `
      INSERT INTO review_schedule (
        problem_id,
        repetitions,
        interval_days,
        ease_factor,
        due_at,
        last_reviewed_at,
        last_quality
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(problem_id) DO UPDATE SET
        repetitions = excluded.repetitions,
        interval_days = excluded.interval_days,
        ease_factor = excluded.ease_factor,
        due_at = excluded.due_at,
        last_reviewed_at = excluded.last_reviewed_at,
        last_quality = excluded.last_quality
      `,
      [
        entry.problemId,
        entry.repetitions,
        entry.intervalDays,
        entry.easeFactor,
        entry.dueAt,
        entry.lastReviewedAt,
        entry.lastQuality,
      ]
    );
  }

  async listAllWithProblems(): Promise<ReviewRow[]> {
    return sqlite.all<ReviewRow>(
      `
      SELECT
        r.problem_id,
        r.repetitions,
        r.interval_days,
        r.ease_factor,
        r.due_at,
        r.last_reviewed_at,
        r.last_quality,
        p.provider,
        p.provider_problem_id,
        p.title,
        p.rating,
        p.tags
      FROM review_schedule r
      INNER JOIN problems p ON p.id = r.problem_id
      ORDER BY r.due_at ASC
      `
    );
  }

  async remove(problemId: string): Promise<void> {
    await sqlite.run(`DELETE FROM review_schedule WHERE problem_id = ?`, [
      problemId,
    ]);
  }
}
