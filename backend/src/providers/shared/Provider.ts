import type { Problem } from "../../types/Problem";

export interface Provider {
  readonly name: string;

  sync(): Promise<void>;

  getProblems(): Promise<Problem[]>;

  getProblem(id: string): Promise<Problem | null>;

  search(query: string): Promise<Problem[]>;
}