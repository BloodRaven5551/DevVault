export interface CodeforcesProblem {
  contestId: number;
  index: string;
  name: string;
  rating?: number;
  tags: string[];
}

export interface CodeforcesResponse {
  status: string;
  result: {
    problems: CodeforcesProblem[];
  };
}