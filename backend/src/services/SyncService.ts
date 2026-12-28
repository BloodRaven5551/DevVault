import fs from "fs/promises";
import path from "path";

import { WORKSPACE_ROOT } from "../config/workspace";
import { AnalyticsRepository } from "../repositories/AnalyticsRepository";
import { ProblemRepository } from "../repositories/ProblemRepository";
import { QueueRepository, type QueueSummary } from "../repositories/QueueRepository";
import type { Problem } from "../types/Problem";
import { WorkspaceManager } from "../workspace/managers/WorkspaceManager";
import { CodeforcesSyncService } from "./CodeforcesSyncService";
import { ProblemService } from "./ProblemService";

export interface SyncSubmissionItem {
  id: string;
  provider: string;
  providerProblemId: string;
  title: string;
  url?: string;
  submitUrl: string;
  language: string;
  lastLocalAcAt: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface SyncStatusSnapshot {
  catalog: {
    totalProblems: number;
    offlineProblems: number;
    bookmarkedProblems: number;
    providers: string[];
    lastCatalogSyncAt: string | null;
  };
  handleSync: {
    handle: string | null;
    lastHandleSyncAt: string | null;
  };
  queue: QueueSummary;
  storage: {
    databaseBytes: number;
    workspaceBytes: number;
    totalBytes: number;
  };
  submissions: {
    pendingSubmit: SyncSubmissionItem[];
    verified: SyncSubmissionItem[];
  };
}

function buildSubmitUrl(problem: Problem): string {
  const provider = problem.provider.toLowerCase();

  if (provider === "codeforces") {
    const match = problem.providerProblemId.match(/^(\d+)([A-Za-z0-9]+)$/);
    if (match) {
      return `https://codeforces.com/problemset/submit/${match[1]}/${match[2]}`;
    }
    return "https://codeforces.com/problemset/submit";
  }

  if (provider === "atcoder") {
    const urlMatch = problem.url?.match(/\/contests\/([^/]+)\/tasks\/([^/?#]+)/);
    if (urlMatch) {
      return `https://atcoder.jp/contests/${urlMatch[1]}/submit?taskScreenName=${urlMatch[2]}`;
    }
    return problem.url || "https://atcoder.jp/";
  }

  return problem.url || "#";
}

async function getDirectorySize(dirPath: string): Promise<number> {
  let total = 0;
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        total += await getDirectorySize(fullPath);
      } else if (entry.isFile()) {
        const stat = await fs.stat(fullPath);
        total += stat.size;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

async function getFileSize(filePath: string): Promise<number> {
  try {
    const stat = await fs.stat(filePath);
    return stat.size;
  } catch {
    return 0;
  }
}

export class SyncService {
  private readonly problemRepository = new ProblemRepository();
  private readonly analyticsRepository = new AnalyticsRepository();
  private readonly queueRepository = new QueueRepository();
  private readonly workspaceManager = new WorkspaceManager();
  private readonly problemService = new ProblemService();
  private readonly cfSyncService = new CodeforcesSyncService();

  async getStatus(): Promise<SyncStatusSnapshot> {
    const dbPath = path.join(process.cwd(), "database", "devvault.db");

    const [
      stats,
      lastCatalogSyncAt,
      handle,
      lastHandleSyncAt,
      queue,
      databaseBytes,
      workspaceBytes,
      workspaceKeys,
    ] = await Promise.all([
      this.problemRepository.getStats(),
      this.analyticsRepository.getSetting("last_catalog_sync"),
      this.analyticsRepository.getSetting("codeforces_handle"),
      this.analyticsRepository.getSetting("codeforces_last_sync"),
      this.queueRepository.getSummary(),
      getFileSize(dbPath),
      getDirectorySize(WORKSPACE_ROOT),
      this.workspaceManager.listExistingWorkspaceKeys(),
    ]);

    // Map of verified AC problems from synced external submissions
    const externalRows = await this.analyticsRepository.getExternalSubmissions(
      handle ?? undefined
    );
    const verifiedMap = new Map<string, string>();
    for (const row of externalRows) {
      const v = row.verdict.toUpperCase();
      if (v === "OK" || v === "AC") {
        const key = `${row.provider.toLowerCase()}:${row.provider_problem_id}`;
        if (!verifiedMap.has(key)) {
          verifiedMap.set(key, new Date(row.submitted_at * 1000).toISOString());
        }
      }
    }

    const pendingSubmit: SyncSubmissionItem[] = [];
    const verified: SyncSubmissionItem[] = [];

    for (const key of workspaceKeys) {
      const sep = key.indexOf(":");
      if (sep === -1) continue;
      const provider = key.slice(0, sep);
      const providerProblemId = key.slice(sep + 1);

      const stub = { provider, providerProblemId } as Problem;
      const status = await this.workspaceManager.getStatus(stub);
      if (!status.solved) continue;

      const problem =
        (await this.problemRepository.getByProviderProblem(
          provider,
          providerProblemId
        )) ?? {
          ...stub,
          id: `${provider}-${providerProblemId}`,
          title: providerProblemId,
          difficulty: "Unrated" as const,
          tags: [],
          statement: "",
          examples: [],
          lastUpdated: new Date(),
        };

      const subs = await this.workspaceManager.loadSubmissions(problem);
      const latestAc = subs.find((s) => s.verdict === "AC");
      const verifiedAt = verifiedMap.get(key);

      const entry: SyncSubmissionItem = {
        id: problem.id,
        provider: problem.provider,
        providerProblemId: problem.providerProblemId,
        title: problem.title,
        url: problem.url,
        submitUrl: buildSubmitUrl(problem),
        language: latestAc?.language ?? "cpp",
        lastLocalAcAt: latestAc?.timestamp ?? new Date().toISOString(),
        verified: Boolean(verifiedAt),
        verifiedAt,
      };

      if (verifiedAt) {
        verified.push(entry);
      } else {
        pendingSubmit.push(entry);
      }
    }

    pendingSubmit.sort((a, b) =>
      b.lastLocalAcAt.localeCompare(a.lastLocalAcAt)
    );
    verified.sort((a, b) => b.lastLocalAcAt.localeCompare(a.lastLocalAcAt));

    return {
      catalog: {
        totalProblems: stats.totalProblems,
        offlineProblems: stats.offlineCount,
        bookmarkedProblems: stats.bookmarkedCount,
        providers: stats.providers,
        lastCatalogSyncAt,
      },
      handleSync: {
        handle,
        lastHandleSyncAt,
      },
      queue,
      storage: {
        databaseBytes,
        workspaceBytes,
        totalBytes: databaseBytes + workspaceBytes,
      },
      submissions: {
        pendingSubmit,
        verified,
      },
    };
  }

  async syncAll(optionalHandle?: string): Promise<{
    catalogSynced: number;
    handleSynced: number | null;
    warnings: string[];
    status: SyncStatusSnapshot;
  }> {
    const warnings: string[] = [];

    // 1. Refresh problem catalogs (Codeforces + AtCoder)
    let catalogSynced = 0;
    try {
      const catResult = await this.problemService.refreshProblems();
      catalogSynced = catResult.syncedCount;
      await this.analyticsRepository.setSetting(
        "last_catalog_sync",
        new Date().toISOString()
      );
      for (const fail of catResult.failedProviders) {
        warnings.push(`${fail.provider}: ${fail.error}`);
      }
    } catch (error) {
      warnings.push(
        `Catalog sync failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    // 2. Sync Codeforces submission verdicts if handle is set
    const configuredHandle =
      optionalHandle?.trim() ||
      (await this.analyticsRepository.getSetting("codeforces_handle"));
    let handleSynced: number | null = null;

    if (configuredHandle) {
      try {
        const res = await this.cfSyncService.syncHandle(configuredHandle);
        handleSynced = res.syncedCount;
      } catch (error) {
        warnings.push(
          `Handle sync (${configuredHandle}) failed: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
    }

    const status = await this.getStatus();
    return {
      catalogSynced,
      handleSynced,
      warnings,
      status,
    };
  }

  async getSolutionForSubmit(problemId: string): Promise<{
    problemId: string;
    provider: string;
    providerProblemId: string;
    submitUrl: string;
    language: string;
    code: string;
  } | null> {
    const problem = await this.problemRepository.getById(problemId);
    if (!problem) return null;

    const [code, metadata] = await Promise.all([
      this.workspaceManager.loadSolution(problem),
      this.workspaceManager.loadMetadata(problem),
    ]);

    return {
      problemId: problem.id,
      provider: problem.provider,
      providerProblemId: problem.providerProblemId,
      submitUrl: buildSubmitUrl(problem),
      language: metadata.language,
      code,
    };
  }

  async queueSubmitHandoff(problemId: string): Promise<{
    problemId: string;
    provider: string;
    providerProblemId: string;
    submitUrl: string;
    language: string;
    code: string;
    createdAt: string;
  } | null> {
    const payload = await this.getSolutionForSubmit(problemId);
    if (!payload) return null;

    const handoff = {
      ...payload,
      createdAt: new Date().toISOString(),
    };
    await this.analyticsRepository.setSetting(
      "pending_submit",
      JSON.stringify(handoff)
    );
    return handoff;
  }

  async getPendingSubmitHandoff(): Promise<{
    problemId: string;
    provider: string;
    providerProblemId: string;
    submitUrl: string;
    language: string;
    code: string;
    createdAt: string;
  } | null> {
    const raw = await this.analyticsRepository.getSetting("pending_submit");
    if (!raw) return null;

    try {
      const parsed = JSON.parse(raw) as {
        problemId: string;
        provider: string;
        providerProblemId: string;
        submitUrl: string;
        language: string;
        code: string;
        createdAt: string;
      };
      // Expire stale handoffs after 10 minutes
      const ageMs = Date.now() - new Date(parsed.createdAt).getTime();
      if (Number.isNaN(ageMs) || ageMs > 10 * 60 * 1000) {
        await this.clearPendingSubmitHandoff();
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async clearPendingSubmitHandoff(): Promise<void> {
    await this.analyticsRepository.setSetting("pending_submit", "");
  }
}
