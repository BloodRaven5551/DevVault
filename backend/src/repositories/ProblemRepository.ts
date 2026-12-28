import type { Problem } from "../types/Problem";
import * as sqlite from "../database/sqlite";
import { mapProblemRow } from "./problemRowMapper";

export interface CatalogQuery {
  q?: string;
  provider?: string;
  minRating?: number;
  maxRating?: number;
  offlineOnly?: boolean;
  savedOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface CatalogStats {
  totalProblems: number;
  offlineCount: number;
  bookmarkedCount: number;
  providers: string[];
}

export interface CatalogDbResult {
  items: Problem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: CatalogStats;
}

export class ProblemRepository {
  async getAll(): Promise<Problem[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT *
      FROM problems
      ORDER BY
        CASE WHEN rating IS NULL THEN 1 ELSE 0 END,
        rating ASC
      `
    );

    return rows.map((row) => mapProblemRow(row));
  }

  async getByIds(ids: string[]): Promise<Problem[]> {
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => "?").join(", ");
    const rows = await sqlite.all<any>(
      `SELECT * FROM problems WHERE id IN (${placeholders})`,
      ids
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

  async getStats(): Promise<CatalogStats> {
    const [totals, providerRows] = await Promise.all([
      sqlite.get<{
        totalProblems: number;
        offlineCount: number;
        bookmarkedCount: number;
      }>(
        `
        SELECT
          (SELECT COUNT(*) FROM problems) AS totalProblems,
          (SELECT COUNT(*) FROM problems WHERE statement IS NOT NULL AND TRIM(statement) != '') AS offlineCount,
          (SELECT COUNT(*) FROM bookmarks) AS bookmarkedCount
        `
      ),
      sqlite.all<{ provider: string }>(
        `SELECT DISTINCT LOWER(provider) AS provider FROM problems ORDER BY provider ASC`
      ),
    ]);

    return {
      totalProblems: totals?.totalProblems ?? 0,
      offlineCount: totals?.offlineCount ?? 0,
      bookmarkedCount: totals?.bookmarkedCount ?? 0,
      providers: providerRows.map((r) => r.provider),
    };
  }

  async getCatalog(query: CatalogQuery): Promise<CatalogDbResult> {
    const page = Math.max(1, Math.floor(query.page ?? 1));
    const limit = Math.min(200, Math.max(1, Math.floor(query.limit ?? 40)));
    const offset = (page - 1) * limit;

    const where: string[] = [];
    const params: unknown[] = [];

    if (query.q && query.q.trim()) {
      const like = `%${query.q.trim()}%`;
      where.push("(p.title LIKE ? OR p.tags LIKE ? OR p.provider_problem_id LIKE ?)");
      params.push(like, like, like);
    }

    if (query.provider && query.provider.trim() && query.provider !== "all") {
      where.push("LOWER(p.provider) = LOWER(?)");
      params.push(query.provider.trim());
    }

    if (query.minRating !== undefined && Number.isFinite(query.minRating)) {
      where.push("p.rating IS NOT NULL AND p.rating >= ?");
      params.push(query.minRating);
    }

    if (query.maxRating !== undefined && Number.isFinite(query.maxRating)) {
      where.push("p.rating IS NOT NULL AND p.rating <= ?");
      params.push(query.maxRating);
    }

    if (query.offlineOnly) {
      where.push("p.statement IS NOT NULL AND TRIM(p.statement) != ''");
    }

    if (query.savedOnly) {
      where.push(
        "EXISTS (SELECT 1 FROM bookmarks b WHERE b.problem_id = p.id)"
      );
    }

    const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const [countRow, rows, stats] = await Promise.all([
      sqlite.get<{ total: number }>(
        `SELECT COUNT(*) AS total FROM problems p ${whereClause}`,
        params
      ),
      sqlite.all<any>(
        `
        SELECT p.*
        FROM problems p
        ${whereClause}
        ORDER BY
          CASE WHEN p.statement IS NOT NULL AND TRIM(p.statement) != '' THEN 0 ELSE 1 END,
          CASE WHEN p.rating IS NULL THEN 1 ELSE 0 END,
          p.rating ASC,
          p.provider_problem_id ASC
        LIMIT ? OFFSET ?
        `,
        [...params, limit, offset]
      ),
      this.getStats(),
    ]);

    const total = countRow?.total ?? 0;

    return {
      items: rows.map((row) => mapProblemRow(row)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      stats,
    };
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
    await sqlite.run(`DELETE FROM problems`);
  }

  async count(): Promise<number> {
    const row = await sqlite.get<{ count: number }>(
      `SELECT COUNT(*) AS count FROM problems`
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
      ORDER BY
        CASE WHEN statement IS NOT NULL AND TRIM(statement) != '' THEN 0 ELSE 1 END,
        CASE WHEN rating IS NULL THEN 1 ELSE 0 END,
        rating ASC
      LIMIT 100
      `,
      [`%${query}%`, `%${query}%`, `%${query}%`]
    );

    return rows.map((row) => mapProblemRow(row));
  }
}
