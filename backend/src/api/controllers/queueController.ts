import { Request, Response } from "express";
import { QueueService, type EnqueueRequest } from "../../services/QueueService";

const service = new QueueService();

export async function getQueue(_req: Request, res: Response) {
  try {
    res.json(await service.getState());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load download queue." });
  }
}

export async function enqueueProblems(req: Request, res: Response) {
  try {
    const result = await service.enqueue((req.body ?? {}) as EnqueueRequest);
    res.status(200).json({
      message:
        result.enqueued > 0
          ? `Queued ${result.enqueued} problem${result.enqueued === 1 ? "" : "s"} for offline download.`
          : "No missing problems matched to queue.",
      ...result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to enqueue problems." });
  }
}

export async function claimNextQueueItem(_req: Request, res: Response) {
  try {
    const item = await service.claimNext();
    res.json({ item });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to claim next queue item." });
  }
}

export async function completeQueueItem(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    const { status, error } = req.body ?? {};
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid queue item id." });
    }
    if (status !== "done" && status !== "failed") {
      return res.status(400).json({ error: "Invalid 'status'." });
    }

    const summary = await service.completeItem(
      id,
      status,
      typeof error === "string" ? error : undefined
    );
    res.json({ summary });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update queue item." });
  }
}

export async function retryFailedQueue(_req: Request, res: Response) {
  try {
    res.json({ summary: await service.retryFailed() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retry failed items." });
  }
}

export async function resetStuckQueue(_req: Request, res: Response) {
  try {
    res.json({ summary: await service.resetStuck() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to reset downloading items." });
  }
}

export async function clearCompletedQueue(_req: Request, res: Response) {
  try {
    res.json({ summary: await service.clearCompleted() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to clear completed items." });
  }
}

export async function clearAllQueue(_req: Request, res: Response) {
  try {
    res.json({ summary: await service.clearAll() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to clear queue." });
  }
}

export async function removeQueueItem(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid queue item id." });
    }
    res.json({ summary: await service.removeItem(id) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to remove queue item." });
  }
}
