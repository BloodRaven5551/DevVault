import type { Problem } from "../types/Problem";
import {
  getProblems,
  getProblem,
} from "../api/problems";

export class ProblemService {
  async getProblems(): Promise<Problem[]> {
    return getProblems();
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

  async getProblem(id: string): Promise<Problem> {
    return getProblem(id);
  }
}