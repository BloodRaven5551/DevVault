import type { Problem } from "../types/Problem";
import * as sqlite from "../database/sqlite";
import { mapProblemRow } from "./problemRowMapper";

export class BookmarkRepository {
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
   * Return all bookmarked problem IDs.
   */
  async getAllIds(): Promise<Set<string>> {
    const rows = await sqlite.all<{ problem_id: string }>(
      `
      SELECT problem_id
      FROM bookmarks
      `
    );

    return new Set(rows.map((row) => row.problem_id));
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

    return rows.map((row) => mapProblemRow(row));
  }
}
