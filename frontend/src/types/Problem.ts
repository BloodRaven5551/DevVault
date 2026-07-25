export interface Problem {
  id: string;

  provider: string;

  providerProblemId: string;

  title: string;

  difficulty: Difficulty;

  rating?: number;

  tags: string[];

  statement: string;

  input?: string;

  output?: string;

  examples: Example[];

  constraints?: string;

  editorial?: string;

  lastUpdated: Date;
}

export interface Example {
  input: string;
  output: string;
  explanation?: string;
}

export type Difficulty =
  | "Easy"
  | "Medium"
  | "Hard"
  | "Unrated";