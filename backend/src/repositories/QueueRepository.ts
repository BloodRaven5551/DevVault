import * as sqlite from "../database/sqlite";

export type QueueStatus = "pending" | "downloading" | "done" | "failed";

export interface QueueItem {
  id: number;
  problemId: string;
  provider: string;
  providerProblemId: string;
  title: string;
  url: string;
  status: QueueStatus;
  error: string | null;
  attempts: number;
  createdAt: string;
  updatedAt: string;
}

export interface QueueSummary {
  pending: number;
  downloading: number;
  done: number;
  failed: number;
  total: number;
}

function mapQueueRow(row: any): QueueItem {
  return {
    id: row.id,
    problemId: row.problem_id,
    provider: row.provider,
    providerProblemId: row.provider_problem_id,
    title: row.title,
    url: row.url,
    status: row.status as QueueStatus,
    error: row.error ?? null,
    attempts: row.attempts ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class QueueRepository {
  async list(): Promise<QueueItem[]> {
    const rows = await sqlite.all<any>(
      `
      SELECT *
      FROM download_queue
      ORDER BY
        CASE status
          WHEN 'downloading' THEN 0
          WHEN 'pending' THEN 1
          WHEN 'failed' THEN 2
          ELSE 3
        END,
        id ASC
      `
    );
    return rows.map(mapQueueRow);
  }

  async getSummary(): Promise<QueueSummary> {
    const row = await sqlite.get<{
      pending: number;
      downloading: number;
      done: number;
      failed: number;
      total: number;
    }>(
      `
      SELECT
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'downloading' THEN 1 ELSE 0 END) AS downloading,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
        COUNT(*) AS total
      FROM download_queue
      `
    );

    return {
      pending: row?.pending ?? 0,
      downloading: row?.downloading ?? 0,
      done: row?.done ?? 0,
      failed: row?.failed ?? 0,
      total: row?.total ?? 0,
    };
  }

  async enqueueMany(
    items: Array<{
      problemId: string;
      provider: string;
      providerProblemId: string;
      title: string;
      url: string;
    }>
  ): Promise<number> {
    if (items.length === 0) return 0;

    let added = 0;
    await sqlite.run("BEGIN TRANSACTION");
    try {
      for (const item of items) {
        await sqlite.run(
          `
          INSERT INTO download_queue (
            problem_id,
            provider,
            provider_problem_id,
            title,
            url,
            status,
            error,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, 'pending', NULL, CURRENT_TIMESTAMP)
          ON CONFLICT(problem_id) DO UPDATE SET
            url = excluded.url,
            title = excluded.title,
            status = CASE
              WHEN download_queue.status = 'failed' THEN 'pending'
              ELSE download_queue.status
            END,
            error = CASE
              WHEN download_queue.status = 'failed' THEN NULL
              ELSE download_queue.error
            END,
            updated_at = CURRENT_TIMESTAMP
          `,
          [
            item.problemId,
            item.provider.toLowerCase(),
            item.providerProblemId,
            item.title,
            item.url,
          ]
        );
        added += 1;
      }
      await sqlite.run("COMMIT");
      return added;
    } catch (error) {
      await sqlite.run("ROLLBACK");
      throw error;
    }
  }

  async claimNext(): Promise<QueueItem | null> {
    const next = await sqlite.get<any>(
      `
      SELECT *
      FROM download_queue
      WHERE status = 'pending'
      ORDER BY id ASC
      LIMIT 1
      `
    );
    if (!next) return null;

    await sqlite.run(
      `
      UPDATE download_queue
      SET
        status = 'downloading',
        attempts = attempts + 1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
      [next.id]
    );

    const updated = await sqlite.get<any>(
      `SELECT * FROM download_queue WHERE id = ?`,
      [next.id]
    );
    return updated ? mapQueueRow(updated) : null;
  }

  async markComplete(
    id: number,
    status: "done" | "failed",
    error?: string
  ): Promise<void> {
    await sqlite.run(
      `
      UPDATE download_queue
      SET
        status = ?,
        error = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
      [status, status === "failed" ? (error ?? "Unknown error") : null, id]
    );
  }

  async resetStuckDownloading(): Promise<void> {
    await sqlite.run(
      `
      UPDATE download_queue
      SET status = 'pending', updated_at = CURRENT_TIMESTAMP
      WHERE status = 'downloading'
      `
    );
  }

  async retryFailed(): Promise<void> {
    await sqlite.run(
      `
      UPDATE download_queue
      SET status = 'pending', error = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE status = 'failed'
      `
    );
  }

  async clearCompleted(): Promise<void> {
    await sqlite.run(`DELETE FROM download_queue WHERE status = 'done'`);
  }

  async clearAll(): Promise<void> {
    await sqlite.run(`DELETE FROM download_queue`);
  }

  async removeById(id: number): Promise<void> {
    await sqlite.run(`DELETE FROM download_queue WHERE id = ?`, [id]);
  }
}
