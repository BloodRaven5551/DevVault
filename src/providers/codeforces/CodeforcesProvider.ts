import type { Provider } from "../shared/Provider";
import type { Problem } from "../../types/Problem";
import type {
  CodeforcesProblem,
  CodeforcesResponse,
} from "./types";

export class CodeforcesProvider implements Provider {
  readonly name = "Codeforces";

  async sync(): Promise<void> {
    return;
  }

  private mapProblem(problem: CodeforcesProblem): Problem {
    return {
      id: `${problem.contestId}${problem.index}`,
      provider: "Codeforces",
      providerProblemId: `${problem.contestId}${problem.index}`,
      title: problem.name,

      difficulty:
        (problem.rating ?? 0) < 1200
          ? "Easy"
          : (problem.rating ?? 0) < 1800
          ? "Medium"
          : "Hard",

      rating: problem.rating,
      tags: problem.tags,

      statement: "",
      input: "",
      output: "",
      examples: [],
      constraints: "",
      editorial: "",
      lastUpdated: new Date(),
    };
  }

  async getProblems(): Promise<Problem[]> {
    const response = await fetch(
      "https://codeforces.com/api/problemset.problems"
    );

    const data: CodeforcesResponse = await response.json();

    return data.result.problems
      .slice(0, 50)
      .map((problem) => this.mapProblem(problem));
  }

  async getProblem(id: string): Promise<Problem | null> {
    const problems = await this.getProblems();

    return problems.find((p) => p.id === id) ?? null;
  }

  async search(query: string): Promise<Problem[]> {
    const problems = await this.getProblems();

    const q = query.toLowerCase();

    return problems.filter(
      (problem) =>
        problem.title.toLowerCase().includes(q) ||
        problem.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }
}