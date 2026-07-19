import { CodeforcesProvider } from "../providers/codeforces/CodeforcesProvider";
import type { Problem } from "../types/Problem";

export class ProblemService {
  private provider = new CodeforcesProvider();

  async getProblems(): Promise<Problem[]> {
    return this.provider.getProblems();
  }

  async getProblem(id: string): Promise<Problem | null> {
    return this.provider.getProblem(id);
  }

  async search(query: string): Promise<Problem[]> {
    return this.provider.search(query);
  }
}