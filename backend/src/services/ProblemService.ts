import { ProviderManager } from "../providers/ProviderManager";
import { ProblemRepository } from "../repositories/ProblemRepository";
import type { Problem } from "../types/Problem";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";

export class ProblemService {
  private readonly providerManager = new ProviderManager();
  private readonly repository = new ProblemRepository();
  private readonly workspaceManager = new WorkspaceManager();

  /**
   * Fetches problems from all configured providers.
   */
  private async fetchAllProviderProblems(): Promise<Problem[]> {
    const providers = this.providerManager.getProviders();

    const allProblems: Problem[] = [];

    for (const provider of providers) {
      const problems = await provider.getProblems();
      allProblems.push(...problems);
    }

    return allProblems;
  }

  /**
   * Returns cached problems if available.
   * Otherwise fetches from providers and caches them.
   */
  async getProblems(): Promise<Problem[]> {
    if (await this.repository.exists()) {
      console.log("Returning problems from SQLite.");
      return await this.repository.getAll();
    }

    console.log("Fetching problems from providers...");

    const allProblems = await this.fetchAllProviderProblems();

    await this.repository.saveAll(allProblems);

    console.log(`Cached ${allProblems.length} problems.`);

    return allProblems;
  }

  /**
   * Returns a single problem by ID.
   */
  async getProblem(id: string): Promise<Problem | null> {
    const problem = await this.repository.getById(id);

    if (!problem) {
        return null;
    }

    if (!(await this.workspaceManager.workspaceExists(problem))) {
        await this.workspaceManager.createWorkspace(problem);
    }

    return problem;
  }

  /**
   * Searches cached problems.
   */
  async search(query: string): Promise<Problem[]> {
    return await this.repository.search(query);
  }

  /**
   * Refreshes the local cache from all providers.
   */
  async refreshProblems(): Promise<void> {
    console.log("Refreshing problem cache...");

    const allProblems = await this.fetchAllProviderProblems();

    await this.repository.clear();
    await this.repository.saveAll(allProblems);

    console.log(`Refreshed ${allProblems.length} problems.`);
  }
}