import { ProblemRepository } from "../repositories/ProblemRepository";
import type { Problem } from "../types/Problem";
import { CodeLintService } from "./CodeLintService";

export type HintLevel = "nudge" | "approach" | "edge_case";

export interface HintResponse {
  level: HintLevel;
  source: "ollama" | "offline-heuristics";
  model?: string;
  hint: string;
}

const DEFAULT_OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const DEFAULT_OLLAMA_MODEL = process.env.OLLAMA_MODEL || "";

const TAG_HINTS: Record<
  string,
  { nudge: string; approach: string; edge: string }
> = {
  dp: {
    nudge: "Look for overlapping subproblems—what minimal state describes a prefix/interval/choice?",
    approach: "Define `dp[state]` explicitly, write the transition from smaller states, and identify the base cases before optimizing space/time.",
    edge: "Double-check initialization (`INF` vs `0` vs `-1`), overflow during addition, and whether `n = 0` or `n = 1` hits the base case properly.",
  },
  greedy: {
    nudge: "Ask which local choice can never hurt the global optimum—try sorting or checking extremal values first.",
    approach: "Propose an exchange argument: if an optimal solution differs from your greedy choice, show you can swap them without worsening the answer.",
    edge: "Test greedy assumptions against ties, all-equal elements, and small counterexamples in the **Stress** tab!",
  },
  "binary search": {
    nudge: "Is the answer (or feasibility condition) monotonic? Can you write `can(mid)` in linear time?",
    approach: "Binary search over the answer range `[lo, hi]` with a clean boolean predicate `ok(x)`. Keep the invariant consistent (`lo` always feasible or `hi` always feasible).",
    edge: "Watch for `mid = lo + (hi - lo) / 2` overflow, off-by-one termination (`lo < hi` vs `lo <= hi`), and tight `hi` upper bounds.",
  },
  graphs: {
    nudge: "Model items as nodes and allowed transitions/constraints as directed or undirected edges.",
    approach: "Pick the simplest matching traversal: BFS for unweighted shortest paths, Dijkstra for non-negative weights, DSU for connectivity, or topological sort for DAGs.",
    edge: "Check disconnected components, self-loops, multi-edges, and whether edges are 1-indexed vs 0-indexed.",
  },
  trees: {
    nudge: "Root the tree arbitrarily (e.g. node 1) and think what each subtree needs to report to its parent.",
    approach: "Use DFS bottom-up DP (or rerooting if every node needs an answer). For path/ancestor queries, consider binary lifting.",
    edge: "Test a single-node tree (`n = 1`), a star graph, and a long line/chain (deep recursion risk in Python!).",
  },
  "two pointers": {
    nudge: "If a subarray/pair grows or shrinks, does validity change monotonically at both ends?",
    approach: "Maintain a window `[l, r]`, advance `r` greedily, and shrink `l` while the invariant holds (or is violated). Sort first if order does not matter.",
    edge: "Verify empty windows, negative numbers (which break monotonic sums!), and resetting pointers per test case.",
  },
  "number theory": {
    nudge: "Think in terms of prime factorization, GCD/LCM, or modular remainders rather than raw numbers.",
    approach: "Factor numbers up to $\\sqrt{n}$, use sieve for repeated queries, and apply fast modular exponentiation for large powers.",
    edge: "Watch for `mod` negative values `((a % M) + M) % M`, `n = 1` (neither prime nor composite), and overflow before taking `% M`.",
  },
  strings: {
    nudge: "Count character frequencies, look at prefixes/suffixes, or check simple structural invariants (palindromes, adjacent duplicates).",
    approach: "Consider frequency arrays of size 26, prefix counts, two pointers, or rolling hashes/KMP for substring matching.",
    edge: "Test length 1 strings, all identical characters, and case sensitivity.",
  },
  implementation: {
    nudge: "Simulate the exact statement rules on a tiny hand-drawn example before optimizing anything.",
    approach: "Break the rules into small helper checks so every condition from the problem statement maps cleanly to code.",
    edge: "Re-read output formatting (spaces, newlines, `YES`/`NO` casing) and multiple test case state resets.",
  },
  math: {
    nudge: "Write out answers for `n = 1, 2, 3, 4` and look for a closed-form pattern or invariant.",
    approach: "Try algebraic simplification, parity arguments (even/odd), or bounding the answer with min/max formulas.",
    edge: "Use integer division/ceil carefully: `(a + b - 1) / b` instead of floating-point `ceil(a / b)`.",
  },
};

export class HintService {
  private readonly problemRepository = new ProblemRepository();
  private readonly lintService = new CodeLintService();

  async getOllamaStatus(): Promise<{
    available: boolean;
    model?: string;
    url: string;
  }> {
    try {
      const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/tags`, {
        signal: AbortSignal.timeout(1200),
      });
      if (!res.ok) {
        return { available: false, url: DEFAULT_OLLAMA_URL };
      }
      const data = (await res.json()) as {
        models?: Array<{ name: string }>;
      };
      const firstModel = data.models?.[0]?.name;
      return {
        available: Boolean(DEFAULT_OLLAMA_MODEL || firstModel),
        model: DEFAULT_OLLAMA_MODEL || firstModel,
        url: DEFAULT_OLLAMA_URL,
      };
    } catch {
      return { available: false, url: DEFAULT_OLLAMA_URL };
    }
  }

  private buildPrompt(
    problem: Problem,
    level: HintLevel,
    code?: string
  ): string {
    const instruction =
      level === "nudge"
        ? "Give ONE short directional nudge (2-3 sentences max). Do NOT give the full algorithm or any solution code."
        : level === "approach"
          ? "Explain the high-level algorithm and time complexity clearly (1 short paragraph). Do NOT write full solution code."
          : "List the top 3 concrete edge cases or bugs to watch out for on this specific problem (bullet list). Do NOT write full solution code.";

    return [
      `You are a competitive programming mentor.`,
      `Problem: ${problem.title} (${problem.provider} ${problem.providerProblemId}, rating ${problem.rating ?? "unrated"})`,
      `Tags: ${problem.tags.join(", ") || "none"}`,
      `Statement excerpt:\n${problem.statement.slice(0, 1200)}`,
      code ? `User's current draft (may be incomplete):\n\`\`\`\n${code.slice(0, 800)}\n\`\`\`` : "",
      `Task: ${instruction}`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  private buildOfflineHint(
    problem: Problem,
    level: HintLevel,
    code?: string,
    language?: string
  ): string {
    const matched = problem.tags
      .map((tag) => ({ tag, info: TAG_HINTS[tag.toLowerCase()] }))
      .find((entry) => Boolean(entry.info));

    const lines: string[] = [];

    if (matched?.info) {
      if (level === "nudge") {
        lines.push(`**${matched.tag} nudge:** ${matched.info.nudge}`);
      } else if (level === "approach") {
        lines.push(`**${matched.tag} approach:** ${matched.info.approach}`);
      } else {
        lines.push(`**${matched.tag} edge cases:** ${matched.info.edge}`);
      }
    } else if (level === "nudge") {
      lines.push(
        "Start by working through the smallest sample by hand and ask what invariant stays true at every step."
      );
    } else if (level === "approach") {
      lines.push(
        `Check the input limits first${problem.timeLimit ? ` (${problem.timeLimit})` : ""} to pick your target complexity (e.g. $n \\le 2 \\cdot 10^5$ usually needs $O(n)$ or $O(n \\log n)$).`
      );
    } else {
      lines.push(
        "Check minimum bounds (`n = 1`), all-equal inputs, 32-bit integer overflow, and resetting variables between multiple test cases."
      );
    }

    if (code && level === "edge_case") {
      const report = this.lintService.analyze(code, language ?? "cpp");
      if (report.findings.length > 0) {
        lines.push(
          "",
          "**From your current code:**",
          ...report.findings
            .slice(0, 3)
            .map((f) => `- (L${f.line}) ${f.title}`)
        );
      }
    }

    if (level === "nudge" && problem.tags.length > 0) {
      lines.push("", `*Tags: ${problem.tags.join(", ")}*`);
    }

    return lines.join("\n");
  }

  async getHint(
    problemId: string,
    level: HintLevel,
    code?: string,
    language?: string
  ): Promise<HintResponse | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) return null;

    const status = await this.getOllamaStatus();
    if (status.available && status.model) {
      try {
        const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: status.model,
            prompt: this.buildPrompt(problem, level, code),
            stream: false,
          }),
          signal: AbortSignal.timeout(25000),
        });
        if (res.ok) {
          const data = (await res.json()) as { response?: string };
          if (data.response?.trim()) {
            return {
              level,
              source: "ollama",
              model: status.model,
              hint: data.response.trim(),
            };
          }
        }
      } catch {
        // Fall through cleanly to offline heuristics
      }
    }

    return {
      level,
      source: "offline-heuristics",
      hint: this.buildOfflineHint(problem, level, code, language),
    };
  }
}
