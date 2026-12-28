import * as sqlite from "../database/sqlite";
import type { Problem } from "../types/Problem";
import { mapProblemRow } from "./problemRowMapper";

export interface CollectionSummary {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  totalCount: number;
  offlineCount: number;
}

export class CollectionRepository {
  async list(): Promise<CollectionSummary[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT
        c.id,
        c.name,
        c.description,
        c.created_at,
        COUNT(ci.problem_id) AS total_count,
        SUM(
          CASE
            WHEN p.statement IS NOT NULL AND TRIM(p.statement) != '' THEN 1
            ELSE 0
          END
        ) AS offline_count
      FROM collections c
      LEFT JOIN collection_items ci ON ci.collection_id = c.id
      LEFT JOIN problems p ON p.id = ci.problem_id
      GROUP BY c.id
      ORDER BY c.id DESC
      `
    );

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? "",
      createdAt: row.created_at,
      totalCount: row.total_count ?? 0,
      offlineCount: row.offline_count ?? 0,
    }));
  }

  async getById(id: number): Promise<CollectionSummary | null> {
    const row = await sqlite.get<any>(
      `
      SELECT
        c.id,
        c.name,
        c.description,
        c.created_at,
        COUNT(ci.problem_id) AS total_count,
        SUM(
          CASE
            WHEN p.statement IS NOT NULL AND TRIM(p.statement) != '' THEN 1
            ELSE 0
          END
        ) AS offline_count
      FROM collections c
      LEFT JOIN collection_items ci ON ci.collection_id = c.id
      LEFT JOIN problems p ON p.id = ci.problem_id
      WHERE c.id = ?
      GROUP BY c.id
      `,
      [id]
    );

    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      description: row.description ?? "",
      createdAt: row.created_at,
      totalCount: row.total_count ?? 0,
      offlineCount: row.offline_count ?? 0,
    };
  }

  async create(name: string, description = ""): Promise<CollectionSummary> {
    await sqlite.run(
      `INSERT INTO collections (name, description) VALUES (?, ?)`,
      [name.trim(), description.trim()]
    );
    const row = await sqlite.get<any>(
      `SELECT * FROM collections WHERE name = ?`,
      [name.trim()]
    );
    return {
      id: row.id,
      name: row.name,
      description: row.description ?? "",
      createdAt: row.created_at,
      totalCount: 0,
      offlineCount: 0,
    };
  }

  async delete(id: number): Promise<void> {
    await sqlite.run(`DELETE FROM collections WHERE id = ?`, [id]);
  }

  async addProblems(collectionId: number, problemIds: string[]): Promise<void> {
    if (problemIds.length === 0) return;
    await sqlite.run("BEGIN TRANSACTION");
    try {
      for (const problemId of problemIds) {
        await sqlite.run(
          `
          INSERT OR IGNORE INTO collection_items (collection_id, problem_id)
          VALUES (?, ?)
          `,
          [collectionId, problemId]
        );
      }
      await sqlite.run("COMMIT");
    } catch (error) {
      await sqlite.run("ROLLBACK");
      throw error;
    }
  }

  async removeProblem(collectionId: number, problemId: string): Promise<void> {
    await sqlite.run(
      `
      DELETE FROM collection_items
      WHERE collection_id = ? AND problem_id = ?
      `,
      [collectionId, problemId]
    );
  }

  async getProblems(collectionId: number): Promise<Problem[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT p.*
      FROM problems p
      INNER JOIN collection_items ci ON ci.problem_id = p.id
      WHERE ci.collection_id = ?
      ORDER BY ci.added_at DESC
      `,
      [collectionId]
    );
    return rows.map((row) => mapProblemRow(row));
  }
}
