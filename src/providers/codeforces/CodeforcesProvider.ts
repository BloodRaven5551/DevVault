import type { Problem } from "../../types/Problem";
import type { Provider } from "../shared/Provider";

export class CodeforcesProvider implements Provider {
  readonly name = "Codeforces";

  async sync(): Promise<void> {
    throw new Error("Not implemented");
  }

  async getProblems(): Promise<Problem[]> {
    throw new Error("Not implemented");
  }

  async getProblem(_id: string): Promise<Problem | null> {
    throw new Error("Not implemented");
  }

  async search(_query: string): Promise<Problem[]> {
    throw new Error("Not implemented");
  }
}