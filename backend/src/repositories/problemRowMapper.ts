import type { Example, Problem } from "../types/Problem";

function parseJsonArray<T>(value: string | null | undefined): T[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function mapProblemRow(row: any): Problem {
  return {
    id: row.id,
    provider: row.provider,
    providerProblemId: row.provider_problem_id,
    title: row.title,
    url: row.url ?? undefined,
    difficulty: (row.difficulty ?? "Unrated") as Problem["difficulty"],
    rating: row.rating ?? undefined,
    tags: parseJsonArray<string>(row.tags),
    timeLimit: row.time_limit ?? undefined,
    memoryLimit: row.memory_limit ?? undefined,
    statement: row.statement ?? "",
    input: row.input_spec ?? undefined,
    output: row.output_spec ?? undefined,
    examples: parseJsonArray<Example>(row.examples),
    constraints: row.constraints ?? undefined,
    note: row.note ?? undefined,
    editorial: row.editorial ?? undefined,
    lastUpdated: new Date(row.last_updated),
  };
}
