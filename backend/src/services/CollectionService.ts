import {
  CollectionRepository,
  type CollectionSummary,
} from "../repositories/CollectionRepository";
import type { Problem } from "../types/Problem";
import { QueueService } from "./QueueService";

export class CollectionService {
  private readonly repository = new CollectionRepository();
  private readonly queueService = new QueueService();

  async list(): Promise<CollectionSummary[]> {
    return this.repository.list();
  }

  async create(name: string, description?: string): Promise<CollectionSummary> {
    return this.repository.create(name, description ?? "");
  }

  async getDetails(
    id: number
  ): Promise<{ collection: CollectionSummary; problems: Problem[] } | null> {
    const collection = await this.repository.getById(id);
    if (!collection) return null;
    const problems = await this.repository.getProblems(id);
    return { collection, problems };
  }

  async addProblems(collectionId: number, problemIds: string[]): Promise<void> {
    await this.repository.addProblems(collectionId, problemIds);
  }

  async removeProblem(collectionId: number, problemId: string): Promise<void> {
    await this.repository.removeProblem(collectionId, problemId);
  }

  async delete(id: number): Promise<void> {
    await this.repository.delete(id);
  }

  async queueMissing(id: number) {
    const problems = await this.repository.getProblems(id);
    const missingIds = problems
      .filter((p) => !p.statement?.trim())
      .map((p) => p.id);
    return this.queueService.enqueue({ problemIds: missingIds });
  }
}
