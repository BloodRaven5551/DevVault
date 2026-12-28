import { ProblemRepository } from "../repositories/ProblemRepository";
import {
  CollectionRepository,
  type CollectionSummary,
} from "../repositories/CollectionRepository";
import type { Problem } from "../types/Problem";
import { BuiltInPackService } from "./BuiltInPackService";
import { QueueService } from "./QueueService";

export class CollectionService {
  private readonly repository = new CollectionRepository();
  private readonly problemRepository = new ProblemRepository();
  private readonly builtInPackService = new BuiltInPackService();
  private readonly queueService = new QueueService();

  listTemplates() {
    return this.builtInPackService.listTemplates();
  }

  async installTemplate(templateId: string) {
    return this.builtInPackService.installTemplate(templateId);
  }

  async addByFilter(
    collectionId: number,
    filter: {
      q?: string;
      provider?: string;
      minRating?: number;
      maxRating?: number;
      offlineOnly?: boolean;
      savedOnly?: boolean;
      limit?: number;
    }
  ): Promise<{ addedCount: number }> {
    const limit = Math.min(100, Math.max(1, filter.limit ?? 25));
    const catalog = await this.problemRepository.getCatalog({
      ...filter,
      page: 1,
      limit,
    });
    await this.repository.addProblems(
      collectionId,
      catalog.items.map((p) => p.id)
    );
    return { addedCount: catalog.items.length };
  }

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
