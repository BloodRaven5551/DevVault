import { Request, Response } from "express";
import { SyncService } from "../../services/SyncService";

const service = new SyncService();

export async function getSyncStatus(_req: Request, res: Response) {
  try {
    res.json(await service.getStatus());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load sync status." });
  }
}

export async function runSyncAll(req: Request, res: Response) {
  try {
    const rawHandle = req.body?.handle;
    const handle = typeof rawHandle === "string" ? rawHandle : undefined;
    const result = await service.syncAll(handle);
    res.json({
      message: `Synced ${result.catalogSynced.toLocaleString()} catalog problems${
        result.handleSynced !== null
          ? ` and ${result.handleSynced} Codeforces submissions`
          : ""
      }.`,
      ...result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to run full sync." });
  }
}

export async function getSubmitPayload(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const payload = await service.getSolutionForSubmit(req.params.id);
    if (!payload) {
      return res.status(404).json({ error: "Problem not found." });
    }
    res.json(payload);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load solution." });
  }
}
