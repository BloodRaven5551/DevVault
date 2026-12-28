import {
  AnalyticsRepository,
  type ExternalSubmissionInput,
} from "../repositories/AnalyticsRepository";

export interface CodeforcesProfile {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
}

interface CfUserInfoResponse {
  status: string;
  comment?: string;
  result?: Array<{
    handle: string;
    rating?: number;
    maxRating?: number;
    rank?: string;
    maxRank?: string;
  }>;
}

interface CfUserStatusResponse {
  status: string;
  comment?: string;
  result?: Array<{
    id: number;
    creationTimeSeconds: number;
    programmingLanguage?: string;
    verdict?: string;
    problem: {
      contestId?: number;
      index: string;
      name: string;
      rating?: number;
      tags?: string[];
    };
  }>;
}

export class CodeforcesSyncService {
  private readonly repository = new AnalyticsRepository();

  async syncHandle(rawHandle: string): Promise<{
    profile: CodeforcesProfile;
    syncedCount: number;
    lastSyncAt: string;
  }> {
    const handle = rawHandle.trim();
    if (!handle) {
      throw new Error("Codeforces handle is required.");
    }

    const encodedHandle = encodeURIComponent(handle);
    const [infoRes, statusRes] = await Promise.all([
      fetch(`https://codeforces.com/api/user.info?handles=${encodedHandle}`),
      fetch(
        `https://codeforces.com/api/user.status?handle=${encodedHandle}&from=1&count=1000`
      ),
    ]);

    const infoJson = (await infoRes.json()) as CfUserInfoResponse;
    if (infoJson.status !== "OK" || !infoJson.result?.[0]) {
      throw new Error(
        infoJson.comment || `Codeforces user '${handle}' not found.`
      );
    }

    const statusJson = (await statusRes.json()) as CfUserStatusResponse;
    if (statusJson.status !== "OK" || !Array.isArray(statusJson.result)) {
      throw new Error(
        statusJson.comment || `Failed to fetch submissions for '${handle}'.`
      );
    }

    const rawUser = infoJson.result[0];
    const profile: CodeforcesProfile = {
      handle: rawUser.handle,
      rating: rawUser.rating,
      maxRating: rawUser.maxRating,
      rank: rawUser.rank,
      maxRank: rawUser.maxRank,
    };

    const submissions: ExternalSubmissionInput[] = statusJson.result
      .filter((item) => item.problem && item.problem.contestId !== undefined)
      .map((item) => ({
        id: item.id,
        handle: profile.handle,
        provider: "codeforces",
        providerProblemId: `${item.problem.contestId}${item.problem.index}`,
        title: item.problem.name,
        rating: item.problem.rating,
        tags: item.problem.tags ?? [],
        verdict: item.verdict ?? "OTHER",
        programmingLanguage: item.programmingLanguage,
        submittedAt: item.creationTimeSeconds,
      }));

    const syncedCount =
      await this.repository.saveExternalSubmissions(submissions);
    const lastSyncAt = new Date().toISOString();

    await Promise.all([
      this.repository.setSetting("codeforces_handle", profile.handle),
      this.repository.setSetting("codeforces_profile", JSON.stringify(profile)),
      this.repository.setSetting("codeforces_last_sync", lastSyncAt),
    ]);

    return {
      profile,
      syncedCount,
      lastSyncAt,
    };
  }
}
