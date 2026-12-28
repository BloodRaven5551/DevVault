import { Request, Response } from "express";
import { AnalyticsService } from "../../services/AnalyticsService";
import { CodeforcesSyncService } from "../../services/CodeforcesSyncService";

const analyticsService = new AnalyticsService();
const syncService = new CodeforcesSyncService();

export async function getAnalytics(_req: Request, res: Response) {
  try {
    const snapshot = await analyticsService.getSnapshot();
    res.json(snapshot);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load analytics." });
  }
}

export async function syncCodeforcesHandle(req: Request, res: Response) {
  try {
    const { handle } = req.body ?? {};
    if (typeof handle !== "string" || !handle.trim()) {
      return res.status(400).json({ error: "Missing or invalid 'handle'." });
    }

    const syncResult = await syncService.syncHandle(handle);
    const analytics = await analyticsService.getSnapshot();

    res.json({
      message: `Synced ${syncResult.syncedCount} submissions for ${syncResult.profile.handle}.`,
      syncedCount: syncResult.syncedCount,
      analytics,
    });
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error ? error.message : "Failed to sync Codeforces handle.";
    res.status(400).json({ error: message });
  }
}
