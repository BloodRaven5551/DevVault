import { ProviderManager } from "../providers/ProviderManager";
import { BookmarkRepository } from "../repositories/BookmarkRepository";
import {
  ProblemRepository,
  type CatalogQuery,
  type CatalogStats,
} from "../repositories/ProblemRepository";
import type {
  Difficulty,
  ImportProblemInput,
  Problem,
} from "../types/Problem";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";

function mapRatingToDifficulty(rating?: number): Difficulty {
  if (rating === undefined) {
    return "Unrated";
  }

  if (rating < 1200) {
    return "Easy";
  }

  if (rating < 1800) {
    return "Medium";
  }

  return "Hard";
}

export interface CatalogResponse {
  items: Problem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: CatalogStats & {
    solvedCount: number;
  };
}

export class ProblemService {
  private readonly providerManager = new ProviderManager();
  private readonly repository = new ProblemRepository();
  private readonly bookmarkRepository = new BookmarkRepository();
  private readonly workspaceManager = new WorkspaceManager();

  private async enrichProblems(
    problems: Problem[],
    existingWorkspaceKeys?: Set<string>
  ): Promise<Problem[]> {
    const [bookmarkedIds, workspaceKeys] = await Promise.all([
      this.bookmarkRepository.getAllIds(),
      existingWorkspaceKeys ?? this.workspaceManager.listExistingWorkspaceKeys(),
    ]);

    return Promise.all(
      problems.map(async (problem) => {
        const key = `${problem.provider.toLowerCase()}:${problem.providerProblemId}`;
        const status = workspaceKeys.has(key)
          ? await this.workspaceManager.getStatus(problem)
          : { solved: false, attempted: false };

        return {
          ...problem,
          bookmarked: bookmarkedIds.has(problem.id),
          solved: status.solved,
          attempted: status.attempted,
        };
      })
    );
  }

  private async getLocalSolvedCount(workspaceKeys: Set<string>): Promise<number> {
    let count = 0;
    for (const key of workspaceKeys) {
      const separator = key.indexOf(":");
      if (separator === -1) continue;
      const provider = key.slice(0, separator);
      const providerProblemId = key.slice(separator + 1);
      const status = await this.workspaceManager.getStatus({
        provider,
        providerProblemId,
      } as Problem);
      if (status.solved) count += 1;
    }
    return count;
  }

  private async fetchAllProviderProblems(): Promise<{
    problems: Problem[];
    syncedProviders: string[];
    failedProviders: Array<{ provider: string; error: string }>;
  }> {
    const providers = this.providerManager.getProviders();
    const problems: Problem[] = [];
    const syncedProviders: string[] = [];
    const failedProviders: Array<{ provider: string; error: string }> = [];

    for (const provider of providers) {
      try {
        const list = await provider.getProblems();
        problems.push(...list);
        syncedProviders.push(provider.name);
        console.log(`Fetched ${list.length} problems from ${provider.name}.`);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        console.warn(`Failed to fetch from ${provider.name}: ${message}`);
        failedProviders.push({ provider: provider.name, error: message });
      }
    }

    return { problems, syncedProviders, failedProviders };
  }

  async getProblems(): Promise<Problem[]> {
    if (await this.repository.exists()) {
      const result = await this.repository.getCatalog({ page: 1, limit: 100 });
      return this.enrichProblems(result.items);
    }

    const { problems } = await this.fetchAllProviderProblems();
    if (problems.length > 0) {
      await this.repository.upsertMetadataAll(problems);
    }

    const result = await this.repository.getCatalog({ page: 1, limit: 100 });
    return this.enrichProblems(result.items);
  }

  async getCatalog(query: CatalogQuery): Promise<CatalogResponse> {
    const workspaceKeys = await this.workspaceManager.listExistingWorkspaceKeys();
    const [result, solvedCount] = await Promise.all([
      this.repository.getCatalog(query),
      this.getLocalSolvedCount(workspaceKeys),
    ]);

    const items = await this.enrichProblems(result.items, workspaceKeys);

    return {
      items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      stats: {
        ...result.stats,
        solvedCount,
      },
    };
  }

  async getProblem(id: string): Promise<Problem | null> {
    const problem = await this.repository.getById(id);

    if (!problem) {
      return null;
    }

    if (!(await this.workspaceManager.workspaceExists(problem))) {
      await this.workspaceManager.createWorkspace(problem);
    }

    const [bookmarked, status] = await Promise.all([
      this.bookmarkRepository.exists(problem.id),
      this.workspaceManager.getStatus(problem),
    ]);

    return {
      ...problem,
      bookmarked,
      solved: status.solved,
      attempted: status.attempted,
    };
  }

  async search(query: string): Promise<Problem[]> {
    return this.enrichProblems(await this.repository.search(query));
  }

  async refreshProblems(): Promise<{
    syncedCount: number;
    syncedProviders: string[];
    failedProviders: Array<{ provider: string; error: string }>;
  }> {
    console.log("Refreshing full problem catalog...");

    const { problems, syncedProviders, failedProviders } =
      await this.fetchAllProviderProblems();

    if (problems.length > 0) {
      await this.repository.upsertMetadataAll(problems);
    }

    console.log(
      `Refreshed ${problems.length} problems (${syncedProviders.join(", ") || "none"}).`
    );

    return {
      syncedCount: problems.length,
      syncedProviders,
      failedProviders,
    };
  }

  async importProblem(
    input: ImportProblemInput
  ): Promise<{ problem: Problem; created: boolean }> {
    const provider = input.provider.trim().toLowerCase();
    const providerProblemId = input.providerProblemId.trim();

    const existing = await this.repository.getByProviderProblem(
      provider,
      providerProblemId
    );

    const rating = input.rating ?? existing?.rating;
    const difficulty =
      rating !== undefined
        ? mapRatingToDifficulty(rating)
        : (existing?.difficulty ?? "Unrated");

    const problem: Problem = {
      id: existing?.id ?? `${provider}-${providerProblemId}`,
      provider,
      providerProblemId,
      title: input.title.trim(),
      url: input.url?.trim() || existing?.url,
      difficulty,
      rating,
      tags:
        input.tags && input.tags.length > 0
          ? input.tags
          : (existing?.tags ?? []),
      timeLimit: input.timeLimit?.trim() || existing?.timeLimit,
      memoryLimit: input.memoryLimit?.trim() || existing?.memoryLimit,
      statement: input.statement,
      input: input.input ?? existing?.input,
      output: input.output ?? existing?.output,
      examples: input.examples ?? existing?.examples ?? [],
      constraints: input.constraints ?? existing?.constraints,
      note: input.note ?? existing?.note,
      editorial: input.editorial ?? existing?.editorial,
      lastUpdated: new Date(),
    };

    await this.repository.upsertProblem(problem);

    const saved =
      (await this.repository.getByProviderProblem(provider, providerProblemId)) ??
      problem;

    if (await this.workspaceManager.workspaceExists(saved)) {
      await this.workspaceManager.updateProblemSnapshot(saved);
    } else {
      await this.workspaceManager.createWorkspace(saved);
    }

    return {
      problem: saved,
      created: !existing,
    };
  }
}
