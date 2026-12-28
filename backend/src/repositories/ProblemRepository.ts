import type { Problem } from "../types/Problem";
import * as sqlite from "../database/sqlite";
import { mapProblemRow } from "./problemRowMapper";

export class ProblemRepository {
  async getAll(): Promise<Problem[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT *
      FROM problems
      ORDER BY rating ASC
      `
    );

    return rows.map((row) => mapProblemRow(row));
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

    return row ? mapProblemRow(row) : null;
  }

  async getByProviderProblem(
    provider: string,
    providerProblemId: string
  ): Promise<Problem | null> {
    const row = await sqlite.get<any>(
      `
      SELECT *
      FROM problems
      WHERE LOWER(provider) = LOWER(?)
        AND provider_problem_id = ?
      `,
      [provider, providerProblemId]
    );

    return row ? mapProblemRow(row) : null;
  }

  async upsertProblem(problem: Problem): Promise<void> {
    await sqlite.run(
      `
      INSERT INTO problems (
        id,
        provider,
        provider_problem_id,
        title,
        url,
        difficulty,
        rating,
        tags,
        time_limit,
        memory_limit,
        statement,
        input_spec,
        output_spec,
        examples,
        constraints,
        note,
        editorial,
        last_updated
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(provider, provider_problem_id) DO UPDATE SET
        title = excluded.title,
        url = COALESCE(excluded.url, problems.url),
        difficulty = excluded.difficulty,
        rating = COALESCE(excluded.rating, problems.rating),
        tags = CASE
          WHEN excluded.tags IS NOT NULL AND excluded.tags != '[]' THEN excluded.tags
          ELSE problems.tags
        END,
        time_limit = COALESCE(excluded.time_limit, problems.time_limit),
        memory_limit = COALESCE(excluded.memory_limit, problems.memory_limit),
        statement = CASE
          WHEN excluded.statement != '' THEN excluded.statement
          ELSE problems.statement
        END,
        input_spec = COALESCE(excluded.input_spec, problems.input_spec),
        output_spec = COALESCE(excluded.output_spec, problems.output_spec),
        examples = CASE
          WHEN excluded.examples IS NOT NULL AND excluded.examples != '[]' THEN excluded.examples
          ELSE problems.examples
        END,
        constraints = COALESCE(excluded.constraints, problems.constraints),
        note = COALESCE(excluded.note, problems.note),
        editorial = COALESCE(excluded.editorial, problems.editorial),
        last_updated = CURRENT_TIMESTAMP
      `,
      [
        problem.id,
        problem.provider.toLowerCase(),
        problem.providerProblemId,
        problem.title,
        problem.url ?? null,
        problem.difficulty,
        problem.rating ?? null,
        JSON.stringify(problem.tags),
        problem.timeLimit ?? null,
        problem.memoryLimit ?? null,
        problem.statement,
        problem.input ?? null,
        problem.output ?? null,
        JSON.stringify(problem.examples),
        problem.constraints ?? null,
        problem.note ?? null,
        problem.editorial ?? null,
      ]
    );
  }

  async saveAll(problems: Problem[]): Promise<void> {
    await sqlite.run("BEGIN TRANSACTION");

    try {
      for (const problem of problems) {
        await this.upsertProblem(problem);
      }

      await sqlite.run("COMMIT");
    } catch (error) {
      await sqlite.run("ROLLBACK");
      throw error;
    }
  }

  /**
   * Upserts provider metadata without overwriting imported statements,
   * examples, notes, or deleting bookmarks.
   */
  async upsertMetadataAll(problems: Problem[]): Promise<void> {
    await sqlite.run("BEGIN TRANSACTION");

    try {
      for (const problem of problems) {
        await sqlite.run(
          `
          INSERT INTO problems (
            id,
            provider,
            provider_problem_id,
            title,
            url,
            difficulty,
            rating,
            tags,
            statement,
            examples,
            last_updated
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          ON CONFLICT(provider, provider_problem_id) DO UPDATE SET
            title = excluded.title,
            url = COALESCE(excluded.url, problems.url),
            difficulty = excluded.difficulty,
            rating = excluded.rating,
            tags = excluded.tags,
            last_updated = CURRENT_TIMESTAMP
          `,
          [
            problem.id,
            problem.provider.toLowerCase(),
            problem.providerProblemId,
            problem.title,
            problem.url ?? null,
            problem.difficulty,
            problem.rating ?? null,
            JSON.stringify(problem.tags),
            problem.statement ?? "",
            JSON.stringify(problem.examples ?? []),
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
        OR provider_problem_id LIKE ?
      ORDER BY rating ASC
      `,
      [`%${query}%`, `%${query}%`, `%${query}%`]
    );

    return rows.map((row) => mapProblemRow(row));
  }
}
