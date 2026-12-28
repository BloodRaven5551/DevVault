import * as sqlite from "../database/sqlite";

export interface ExternalSubmissionRow {
  id: number;
  handle: string;
  provider: string;
  provider_problem_id: string;
  title: string;
  rating: number | null;
  tags: string | null;
  verdict: string;
  programming_language: string | null;
  submitted_at: number;
}

export interface ExternalSubmissionInput {
  id: number;
  handle: string;
  provider: string;
  providerProblemId: string;
  title: string;
  rating?: number;
  tags: string[];
  verdict: string;
  programmingLanguage?: string;
  submittedAt: number;
}

export class AnalyticsRepository {
  async getSetting(key: string): Promise<string | null> {
    const row = await sqlite.get<{ value: string }>(
      `SELECT value FROM settings WHERE key = ?`,
      [key]
    );
    return row?.value ?? null;
  }

  async setSetting(key: string, value: string): Promise<void> {
    await sqlite.run(
      `
      INSERT INTO settings (key, value)
      VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `,
      [key, value]
    );
  }

  async saveExternalSubmissions(
    submissions: ExternalSubmissionInput[]
  ): Promise<number> {
    if (submissions.length === 0) {
      return 0;
    }

    await sqlite.run("BEGIN TRANSACTION");
    try {
      for (const sub of submissions) {
        await sqlite.run(
          `
          INSERT OR REPLACE INTO external_submissions (
            id,
            handle,
            provider,
            provider_problem_id,
            title,
            rating,
            tags,
            verdict,
            programming_language,
            submitted_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            sub.id,
            sub.handle.toLowerCase(),
            sub.provider.toLowerCase(),
            sub.providerProblemId,
            sub.title,
            sub.rating ?? null,
            JSON.stringify(sub.tags),
            sub.verdict,
            sub.programmingLanguage ?? null,
            sub.submittedAt,
          ]
        );
      }

      await sqlite.run("COMMIT");
      return submissions.length;
    } catch (error) {
      await sqlite.run("ROLLBACK");
      throw error;
    }
  }

  async getExternalSubmissions(
    handle?: string
  ): Promise<ExternalSubmissionRow[]> {
    if (handle) {
      return sqlite.all<ExternalSubmissionRow>(
        `
        SELECT *
        FROM external_submissions
        WHERE LOWER(handle) = LOWER(?)
        ORDER BY submitted_at DESC
        `,
        [handle]
      );
    }

    return sqlite.all<ExternalSubmissionRow>(
      `
      SELECT *
      FROM external_submissions
      ORDER BY submitted_at DESC
      `
    );
  }
}
