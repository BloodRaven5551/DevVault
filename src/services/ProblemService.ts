import { ProviderManager } from "../providers/ProviderManager";
import type { Problem } from "../types/Problem";

export class ProblemService {
  private manager = new ProviderManager();

  async getProblems(): Promise<Problem[]> {
    const providers = this.manager.getProviders();

    const allProblems: Problem[] = [];

    for (const provider of providers) {
      const problems = await provider.getProblems();
      allProblems.push(...problems);
    }

    return allProblems;
  }

  async search(query: string): Promise<Problem[]> {
    const problems = await this.getProblems();

    return problems.filter(
      (problem) =>
        problem.title.toLowerCase().includes(query.toLowerCase()) ||
        problem.tags.some((tag) =>
          tag.toLowerCase().includes(query.toLowerCase())
        )
    );
  }

  async getProblem(id: string): Promise<Problem | null> {
    const problems = await this.getProblems();

    return problems.find((problem) => problem.id === id) ?? null;
  }
}