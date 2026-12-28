import { ProviderManager } from "../providers/ProviderManager";
import { BookmarkRepository } from "../repositories/BookmarkRepository";
import { ProblemRepository } from "../repositories/ProblemRepository";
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

export class ProblemService {
  private readonly providerManager = new ProviderManager();
  private readonly repository = new ProblemRepository();
  private readonly bookmarkRepository = new BookmarkRepository();
  private readonly workspaceManager = new WorkspaceManager();

  private async enrichProblems(problems: Problem[]): Promise<Problem[]> {
    const bookmarkedIds = await this.bookmarkRepository.getAllIds();

    return Promise.all(
      problems.map(async (problem) => {
        const status = await this.workspaceManager.getStatus(problem);
        return {
          ...problem,
          bookmarked: bookmarkedIds.has(problem.id),
          solved: status.solved,
          attempted: status.attempted,
        };
      })
    );
  }

  private async fetchAllProviderProblems(): Promise<Problem[]> {
    const providers = this.providerManager.getProviders();

    const allProblems: Problem[] = [];

    for (const provider of providers) {
      const problems = await provider.getProblems();
      allProblems.push(...problems);
    }

    return allProblems;
  }

  async getProblems(): Promise<Problem[]> {
    if (await this.repository.exists()) {
      console.log("Returning problems from SQLite.");
      return this.enrichProblems(await this.repository.getAll());
    }

    console.log("Fetching problems from providers...");

    const allProblems = await this.fetchAllProviderProblems();

    await this.repository.upsertMetadataAll(allProblems);

    console.log(`Cached ${allProblems.length} problems.`);

    return this.enrichProblems(await this.repository.getAll());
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

  async refreshProblems(): Promise<void> {
    console.log("Refreshing problem cache...");

    const allProblems = await this.fetchAllProviderProblems();

    await this.repository.upsertMetadataAll(allProblems);

    console.log(`Refreshed ${allProblems.length} problems.`);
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
