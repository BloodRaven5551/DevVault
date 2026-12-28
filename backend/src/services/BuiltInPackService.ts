import { ProblemRepository } from "../repositories/ProblemRepository";
import { CollectionRepository } from "../repositories/CollectionRepository";
import { AnalyticsService } from "./AnalyticsService";
import type { Problem } from "../types/Problem";

export interface BuiltInPackTemplate {
  id: string;
  name: string;
  description: string;
  targetCount: number;
  badge: string;
}

export const BUILT_IN_PACKS: BuiltInPackTemplate[] = [
  {
    id: "cp-starter-50",
    name: "CP Starter 50",
    description:
      "50 approachable Codeforces problems (800–1000) across implementation, math, greedy, and strings.",
    targetCount: 50,
    badge: "Beginner",
  },
  {
    id: "core-dsa-dp-50",
    name: "Core DSA & DP 50",
    description:
      "50 balanced Codeforces problems (1100–1500) covering DP, graphs, trees, binary search, two pointers, and number theory.",
    targetCount: 50,
    badge: "Intermediate",
  },
  {
    id: "classic-75-mix",
    name: "Classic 75 Mix",
    description:
      "DevVault's balanced 75-problem roadmap: 25 Easy (800–1100), 35 Medium (1200–1400), and 15 Hard (1500–1600).",
    targetCount: 75,
    badge: "Most Popular",
  },
  {
    id: "atcoder-abc-40",
    name: "AtCoder ABC Practice 40",
    description:
      "40 modern English AtCoder Beginner Contest tasks (ABC200+) great for crisp implementation and math drills.",
    targetCount: 40,
    badge: "AtCoder",
  },
  {
    id: "weak-tag-booster",
    name: "Weak-Tag Booster 20",
    description:
      "Dynamically picks 20 problems matching your weakest tags near your current comfort rating.",
    targetCount: 20,
    badge: "Adaptive",
  },
];

function pickSpread(pool: Problem[], count: number): Problem[] {
  if (pool.length <= count) return pool;
  const step = pool.length / count;
  const result: Problem[] = [];
  for (let i = 0; i < count; i++) {
    result.push(pool[Math.floor(i * step)]);
  }
  return result;
}

function pickByTags(
  pool: Problem[],
  targetTags: string[],
  limit: number
): Problem[] {
  const chosen: Problem[] = [];
  const usedIds = new Set<string>();
  const perTag = Math.max(1, Math.ceil(limit / targetTags.length));

  for (const tag of targetTags) {
    const matches = pool.filter(
      (p) => !usedIds.has(p.id) && p.tags.includes(tag)
    );
    for (const item of pickSpread(matches, perTag)) {
      if (chosen.length >= limit) return chosen;
      usedIds.add(item.id);
      chosen.push(item);
    }
  }

  for (const item of pool) {
    if (chosen.length >= limit) break;
    if (!usedIds.has(item.id)) {
      usedIds.add(item.id);
      chosen.push(item);
    }
  }

  return chosen;
}

export class BuiltInPackService {
  private readonly problemRepository = new ProblemRepository();
  private readonly collectionRepository = new CollectionRepository();
  private readonly analyticsService = new AnalyticsService();

  listTemplates(): BuiltInPackTemplate[] {
    return BUILT_IN_PACKS;
  }

  private async selectProblemsForTemplate(
    templateId: string
  ): Promise<{ template: BuiltInPackTemplate; problems: Problem[] }> {
    const template = BUILT_IN_PACKS.find((t) => t.id === templateId);
    if (!template) {
      throw new Error(`Unknown built-in pack '${templateId}'.`);
    }

    const all = await this.problemRepository.getAll();
    const cf = all.filter((p) => p.provider.toLowerCase() === "codeforces");

    if (templateId === "cp-starter-50") {
      const pool = cf.filter(
        (p) => p.rating !== undefined && p.rating >= 800 && p.rating <= 1000
      );
      return {
        template,
        problems: pickByTags(
          pool,
          ["implementation", "math", "greedy", "strings", "brute force"],
          50
        ),
      };
    }

    if (templateId === "core-dsa-dp-50") {
      const pool = cf.filter(
        (p) => p.rating !== undefined && p.rating >= 1100 && p.rating <= 1500
      );
      return {
        template,
        problems: pickByTags(
          pool,
          [
            "dp",
            "graphs",
            "trees",
            "binary search",
            "two pointers",
            "number theory",
            "greedy",
          ],
          50
        ),
      };
    }

    if (templateId === "classic-75-mix") {
      const easy = pickByTags(
        cf.filter((p) => p.rating !== undefined && p.rating >= 800 && p.rating <= 1100),
        ["implementation", "math", "greedy", "strings", "sortings"],
        25
      );
      const medium = pickByTags(
        cf.filter((p) => p.rating !== undefined && p.rating >= 1200 && p.rating <= 1400),
        ["dp", "binary search", "two pointers", "greedy", "math", "data structures"],
        35
      );
      const hard = pickByTags(
        cf.filter((p) => p.rating !== undefined && p.rating >= 1500 && p.rating <= 1600),
        ["dp", "graphs", "trees", "number theory", "combinatorics"],
        15
      );
      const combined: Problem[] = [];
      const seen = new Set<string>();
      for (const p of [...easy, ...medium, ...hard]) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          combined.push(p);
        }
      }
      return { template, problems: combined };
    }

    if (templateId === "atcoder-abc-40") {
      const modernAbc = all.filter((p) => {
        if (p.provider.toLowerCase() !== "atcoder") return false;
        const m = p.providerProblemId.match(/^abc(\d+)_([abcd])$/i);
        return Boolean(m && Number(m[1]) >= 200);
      });
      return { template, problems: pickSpread(modernAbc, 40) };
    }

    // Dynamic weak-tag booster using real analytics snapshot
    const snapshot = await this.analyticsService.getSnapshot();
    const target = snapshot.summary.targetRating || 900;
    const weakTags = snapshot.tagStats.slice(0, 5).map((t) => t.tag);
    const ratedCf = cf.filter(
      (p) =>
        p.rating !== undefined &&
        p.rating >= Math.max(800, target - 200) &&
        p.rating <= target + 200
    );
    const pool = ratedCf.length >= 20 ? ratedCf : cf.filter((p) => p.rating !== undefined);
    const picked =
      weakTags.length > 0
        ? pickByTags(pool, weakTags, 20)
        : pickSpread(pool, 20);
    return { template, problems: picked };
  }

  async installTemplate(templateId: string) {
    const { template, problems } = await this.selectProblemsForTemplate(
      templateId
    );

    const existingList = await this.collectionRepository.list();
    let collection = existingList.find((c) => c.name === template.name);
    if (!collection) {
      collection = await this.collectionRepository.create(
        template.name,
        template.description
      );
    }

    await this.collectionRepository.addProblems(
      collection.id,
      problems.map((p) => p.id)
    );

    const refreshed = await this.collectionRepository.getById(collection.id);
    return {
      collection: refreshed ?? collection,
      addedCount: problems.length,
    };
  }
}
