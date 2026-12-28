import type { Provider } from "../shared/Provider";
import type { Difficulty, Problem } from "../../types/Problem";
import type {
  CodeforcesProblem,
  CodeforcesResponse,
} from "./types";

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

export class CodeforcesProvider implements Provider {
  readonly name = "codeforces";

  async sync(): Promise<void> {
    return;
  }

  private mapProblem(problem: CodeforcesProblem): Problem {
    const providerProblemId = `${problem.contestId}${problem.index}`;

    return {
      id: `codeforces-${providerProblemId}`,
      provider: "codeforces",
      providerProblemId,
      title: problem.name,
      url: `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`,

      difficulty: mapRatingToDifficulty(problem.rating),

      rating: problem.rating,
      tags: problem.tags,

      statement: "",
      examples: [],
      lastUpdated: new Date(),
    };
  }

  async getProblems(): Promise<Problem[]> {
    const response = await fetch(
      "https://codeforces.com/api/problemset.problems"
    );

    const data: CodeforcesResponse = await response.json();

    // Kept to 50 until pagination is added in Phase 3
    return data.result.problems
      .slice(0, 50)
      .map((problem) => this.mapProblem(problem));
  }

  async getProblem(id: string): Promise<Problem | null> {
    const problems = await this.getProblems();

    return (
      problems.find(
        (p) => p.id === id || p.providerProblemId === id
      ) ?? null
    );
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
