import { Problem } from "../types/Problem";
import * as sqlite from "../database/sqlite";

export class BookmarkRepository {
  private mapRow(row: any): Problem {
    return {
      id: row.id,
      provider: row.provider,
      providerProblemId: row.provider_problem_id,
      title: row.title,
      difficulty: row.difficulty as Problem["difficulty"],
      rating: row.rating,
      tags: this.parseTags(row.tags),
      statement: row.statement,

      input: undefined,
      output: undefined,
      constraints: undefined,
      editorial: undefined,

      examples: [],

      lastUpdated: new Date(row.last_updated),
    };
  }

  private parseTags(tags: string | null): string[] {
    if (!tags) {
      return [];
    }

    try {
      return JSON.parse(tags);
    } catch {
      return [];
    }
  }

  /**
   * Add a bookmark.
   */
  async add(problemId: string): Promise<void> {
    await sqlite.run(
      `
      INSERT OR IGNORE INTO bookmarks (
        problem_id
      )
      VALUES (?)
      `,
      [problemId]
    );
  }

  /**
   * Remove a bookmark.
   */
  async remove(problemId: string): Promise<void> {
    await sqlite.run(
      `
      DELETE FROM bookmarks
      WHERE problem_id = ?
      `,
      [problemId]
    );
  }

  /**
   * Check if a problem is bookmarked.
   */
  async exists(problemId: string): Promise<boolean> {
    const row = await sqlite.get<{ count: number }>(
      `
      SELECT COUNT(*) AS count
      FROM bookmarks
      WHERE problem_id = ?
      `,
      [problemId]
    );

    return (row?.count ?? 0) > 0;
  }

  /**
   * Return all bookmarked problems.
   */
  async getAll(): Promise<Problem[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT p.*
      FROM problems p
      INNER JOIN bookmarks b
        ON p.id = b.problem_id
      ORDER BY b.created_at DESC
      `
    );

    return rows.map((row) => this.mapRow(row));
  }
}