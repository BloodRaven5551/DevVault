import { Problem } from "../types/Problem";
import * as sqlite from "../database/sqlite";

export class ProblemRepository {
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

  async getAll(): Promise<Problem[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT *
      FROM problems
      ORDER BY rating ASC
      `
    );

    return rows.map((row) => this.mapRow(row));
  }

  async getById(id: string): Promise<Problem | null> {
    const row = await sqlite.get<any>(
      `
      SELECT *
      FROM problems
      WHERE id = ?
      `,
      [id]
    );

    return row ? this.mapRow(row) : null;
  }

  async saveAll(problems: Problem[]): Promise<void> {
    await sqlite.run("BEGIN TRANSACTION");

    try {
      for (const problem of problems) {
        await sqlite.run(
          `
          INSERT OR REPLACE INTO problems (
            id,
            provider,
            provider_problem_id,
            title,
            difficulty,
            rating,
            tags,
            statement,
            last_updated
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          `,
          [
            problem.id,
            problem.provider,
            problem.providerProblemId,
            problem.title,
            problem.difficulty,
            problem.rating,
            JSON.stringify(problem.tags),
            problem.statement,
          ]
        );
      }

      await sqlite.run("COMMIT");
    } catch (error) {
      await sqlite.run("ROLLBACK");
      throw error;
    }
  }

  async clear(): Promise<void> {
    await sqlite.run(
      `
      DELETE FROM problems
      `
    );
  }

  async count(): Promise<number> {
    const row = await sqlite.get<{ count: number }>(
      `
      SELECT COUNT(*) AS count
      FROM problems
      `
    );

    return row?.count ?? 0;
  }

  async exists(): Promise<boolean> {
    return (await this.count()) > 0;
  }

  async search(query: string): Promise<Problem[]> {
  const rows = await sqlite.all<any>(
    `
    SELECT *
    FROM problems
    WHERE
      title LIKE ?
      OR tags LIKE ?
    ORDER BY rating ASC
    `,
    [
      `%${query}%`,
      `%${query}%`,
    ]
  );

  return rows.map((row) => this.mapRow(row));
  } 
}