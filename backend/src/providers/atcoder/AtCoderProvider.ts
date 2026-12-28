import type { Provider } from "../shared/Provider";
import type { Difficulty, Problem } from "../../types/Problem";

interface KenkooooProblem {
  id: string;
  contest_id: string;
  problem_index: string;
  name: string;
  title: string;
}

interface KenkooooModel {
  difficulty?: number;
}

function mapDifficulty(rating?: number): Difficulty {
  if (rating === undefined) return "Unrated";
  if (rating < 800) return "Easy";
  if (rating < 1600) return "Medium";
  return "Hard";
}

function normalizeAtCoderDifficulty(raw?: number): number | undefined {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return undefined;
  }
  // AtCoder difficulty models can be negative for easiest tasks; clamp cleanly at 100
  return Math.max(100, Math.round(raw / 100) * 100);
}

export class AtCoderProvider implements Provider {
  readonly name = "atcoder";

  async sync(): Promise<void> {
    return;
  }

  async getProblems(): Promise<Problem[]> {
    const problemsRes = await fetch(
      "https://kenkoooo.com/atcoder/resources/problems.json"
    );
    if (!problemsRes.ok) {
      throw new Error(`AtCoder problems API returned HTTP ${problemsRes.status}`);
    }
    const rawProblems = (await problemsRes.json()) as KenkooooProblem[];

    let models: Record<string, KenkooooModel> = {};
    try {
      const modelsRes = await fetch(
        "https://kenkoooo.com/atcoder/resources/problem-models.json"
      );
      if (modelsRes.ok) {
        models = (await modelsRes.json()) as Record<string, KenkooooModel>;
      }
    } catch {
      // Optional rating model; proceed without ratings if unavailable
    }

    const now = new Date();
    return rawProblems.map((item) => {
      const rating = normalizeAtCoderDifficulty(models[item.id]?.difficulty);
      return {
        id: `atcoder-${item.id}`,
        provider: "atcoder",
        providerProblemId: item.id,
        title: item.name || item.title,
        url: `https://atcoder.jp/contests/${item.contest_id}/tasks/${item.id}`,
        difficulty: mapDifficulty(rating),
        rating,
        tags: [item.contest_id],
        statement: "",
        examples: [],
        lastUpdated: now,
      };
    });
  }

  async getProblem(id: string): Promise<Problem | null> {
    const problems = await this.getProblems();
    return (
      problems.find((p) => p.id === id || p.providerProblemId === id) ?? null
    );
  }

  async search(query: string): Promise<Problem[]> {
    const problems = await this.getProblems();
    const q = query.toLowerCase();
    return problems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.providerProblemId.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
}
