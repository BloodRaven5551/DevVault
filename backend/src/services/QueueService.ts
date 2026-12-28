import { BookmarkRepository } from "../repositories/BookmarkRepository";
import { ProblemRepository } from "../repositories/ProblemRepository";
import {
  QueueRepository,
  type QueueItem,
  type QueueSummary,
} from "../repositories/QueueRepository";
import type { Problem } from "../types/Problem";

const SUPPORTED_BATCH_PROVIDERS = new Set(["codeforces", "atcoder"]);

export interface EnqueueRequest {
  problemIds?: string[];
  savedOnly?: boolean;
  filter?: {
    q?: string;
    provider?: string;
    minRating?: number;
    maxRating?: number;
    limit?: number;
  };
}

export class QueueService {
  private readonly queueRepository = new QueueRepository();
  private readonly problemRepository = new ProblemRepository();
  private readonly bookmarkRepository = new BookmarkRepository();

  async getState(): Promise<{ items: QueueItem[]; summary: QueueSummary }> {
    const [items, summary] = await Promise.all([
      this.queueRepository.list(),
      this.queueRepository.getSummary(),
    ]);
    return { items, summary };
  }

  async enqueue(request: EnqueueRequest): Promise<{
    enqueued: number;
    skipped: number;
    summary: QueueSummary;
  }> {
    let candidates: Problem[] = [];

    if (request.savedOnly) {
      candidates = await this.bookmarkRepository.getAll();
    } else if (Array.isArray(request.problemIds) && request.problemIds.length > 0) {
      candidates = await this.problemRepository.getByIds(request.problemIds);
    } else if (request.filter) {
      const limit = Math.min(50, Math.max(1, request.filter.limit ?? 20));
      const catalog = await this.problemRepository.getCatalog({
        q: request.filter.q,
        provider: request.filter.provider,
        minRating: request.filter.minRating,
        maxRating: request.filter.maxRating,
        page: 1,
        limit: limit * 2,
      });
      candidates = catalog.items
        .filter((p) => !p.statement?.trim())
        .slice(0, limit);
    }

    const eligible = candidates.filter(
      (p) =>
        Boolean(p.url) &&
        !p.statement?.trim() &&
        SUPPORTED_BATCH_PROVIDERS.has(p.provider.toLowerCase())
    );

    const skipped = candidates.length - eligible.length;
    const enqueued = await this.queueRepository.enqueueMany(
      eligible.map((p) => ({
        problemId: p.id,
        provider: p.provider,
        providerProblemId: p.providerProblemId,
        title: p.title,
        url: p.url!,
      }))
    );

    const summary = await this.queueRepository.getSummary();
    return { enqueued, skipped, summary };
  }

  async claimNext(): Promise<QueueItem | null> {
    return this.queueRepository.claimNext();
  }

  async completeItem(
    id: number,
    status: "done" | "failed",
    error?: string
  ): Promise<QueueSummary> {
    await this.queueRepository.markComplete(id, status, error);
    return this.queueRepository.getSummary();
  }

  async resetStuck(): Promise<QueueSummary> {
    await this.queueRepository.resetStuckDownloading();
    return this.queueRepository.getSummary();
  }

  async retryFailed(): Promise<QueueSummary> {
    await this.queueRepository.retryFailed();
    return this.queueRepository.getSummary();
  }

  async clearCompleted(): Promise<QueueSummary> {
    await this.queueRepository.clearCompleted();
    return this.queueRepository.getSummary();
  }

  async clearAll(): Promise<QueueSummary> {
    await this.queueRepository.clearAll();
    return this.queueRepository.getSummary();
  }

  async removeItem(id: number): Promise<QueueSummary> {
    await this.queueRepository.removeById(id);
    return this.queueRepository.getSummary();
  }
}
