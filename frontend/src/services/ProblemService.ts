import type { Problem } from "../types/Problem";
import { getProblems, getProblem, searchProblems } from "../api/problems";

export class ProblemService {
  async getProblems(): Promise<Problem[]> {
    return getProblems();
  }

  async search(query: string): Promise<Problem[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return getProblems();
    }

    return searchProblems(trimmed);
  }

  async getProblem(id: string): Promise<Problem> {
    return getProblem(id);
  }
}
