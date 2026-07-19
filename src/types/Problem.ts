export interface Problem {
  id: string;

  provider: string;

  providerProblemId: string;

  title: string;

  difficulty: "Easy" | "Medium" | "Hard";

  rating?: number;

  tags: string[];

  statement: string;

  input?: string;

  output?: string;

  examples: string[];

  constraints?: string;

  editorial?: string;

  lastUpdated: Date;
}