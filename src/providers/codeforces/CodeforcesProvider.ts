import type { Problem } from "../../types/Problem";
import type { Provider } from "../shared/Provider";

const mockProblems: Problem[] = [
  {
    id: "1",
    provider: "Codeforces",
    providerProblemId: "4A",
    title: "Watermelon",
    difficulty: "Easy",
    rating: 800,
    tags: ["math", "brute force"],
    statement:
      "One hot summer day Pete and his friend Billy decided to buy a watermelon...",
    input: "The weight of the watermelon.",
    output: "YES or NO.",
    examples: [
      {
        input: "8",
        output: "YES",
      },
      {
        input: "5",
        output: "NO",
      },
    ],
    constraints: "1 ≤ w ≤ 100",
    editorial: "",
    lastUpdated: new Date(),
  },
];

export class CodeforcesProvider implements Provider {
  readonly name = "Codeforces";

  async sync(): Promise<void> {
    return;
  }

  async getProblems(): Promise<Problem[]> {
    return mockProblems;
  }

  async getProblem(id: string): Promise<Problem | null> {
    return mockProblems.find((p) => p.id === id) ?? null;
  }

  async search(query: string): Promise<Problem[]> {
    const q = query.toLowerCase();

    return mockProblems.filter(
      (problem) =>
        problem.title.toLowerCase().includes(q) ||
        problem.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }
}