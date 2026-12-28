export interface Problem {
  id: string;

  provider: string;

  providerProblemId: string;

  title: string;

  url?: string;

  difficulty: Difficulty;

  rating?: number;

  tags: string[];

  timeLimit?: string;

  memoryLimit?: string;

  statement: string;

  input?: string;

  output?: string;

  examples: Example[];

  constraints?: string;

  note?: string;

  editorial?: string;

  lastUpdated: Date;

  bookmarked?: boolean;

  solved?: boolean;

  attempted?: boolean;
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
