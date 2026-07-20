import { ProviderManager } from "../providers/ProviderManager";
import { ProblemRepository } from "../repositories/ProblemRepository";
import type { Problem } from "../types/Problem";

export class ProblemService {
  private providerManager = new ProviderManager();
  private repository = new ProblemRepository();

  async getProblems(): Promise<Problem[]> {
    //Check cache
    if (await this.repository.exists()) {
      console.log("Returning problems from SQLite.");

      return await this.repository.getAll();
    }

    //Fetch from providers
    console.log("Fetching problems from providers...");

    const providers = this.providerManager.getProviders();

    const allProblems: Problem[] = [];

    for (const provider of providers) {
      const problems = await provider.getProblems();
      allProblems.push(...problems);
    }

    //Cache results
    await this.repository.saveAll(allProblems);

    console.log(`Cached ${allProblems.length} problems.`);

    return allProblems;
  }

  async getProblem(id: string): Promise<Problem | null> {
    return await this.repository.getById(id);
  }

  async refreshProblems(): Promise<void> {
    const providers = this.providerManager.getProviders();

    const allProblems: Problem[] = [];

    for (const provider of providers) {
      const problems = await provider.getProblems();
      allProblems.push(...problems);
    }

    await this.repository.clear();
    await this.repository.saveAll(allProblems);

    console.log(`Refreshed ${allProblems.length} problems.`);
  }
}