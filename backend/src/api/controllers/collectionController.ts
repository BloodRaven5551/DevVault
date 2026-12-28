import { Request, Response } from "express";
import { CollectionService } from "../../services/CollectionService";

const service = new CollectionService();

export async function listBuiltInTemplates(_req: Request, res: Response) {
  res.json(service.listTemplates());
}

export async function installBuiltInTemplate(
  req: Request<{ templateId: string }>,
  res: Response
) {
  try {
    const result = await service.installTemplate(req.params.templateId);
    res.status(201).json({
      message: `Installed "${result.collection.name}" (${result.addedCount} problems).`,
      ...result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    res.status(400).json({ error: message });
  }
}

export async function addFilterToCollection(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid collection ID." });
    }
    const result = await service.addByFilter(id, req.body ?? {});
    res.json({
      message: `Added ${result.addedCount} matching problems to pack.`,
      ...result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to add filtered problems." });
  }
}

export async function listCollections(_req: Request, res: Response) {
  try {
    res.json(await service.list());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load collections." });
  }
}

export async function createCollection(req: Request, res: Response) {
  try {
    const { name, description } = req.body ?? {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "Collection name is required." });
    }
    const created = await service.create(
      name,
      typeof description === "string" ? description : ""
    );
    res.status(201).json(created);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("UNIQUE")) {
      return res
        .status(409)
        .json({ error: "A pack with that name already exists." });
    }
    console.error(error);
    res.status(500).json({ error: "Failed to create collection." });
  }
}

export async function getCollection(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid collection ID." });
    }
    const details = await service.getDetails(id);
    if (!details) {
      return res.status(404).json({ error: "Collection not found." });
    }
    res.json(details);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load collection." });
  }
}

export async function addProblemsToCollection(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    const { problemIds } = req.body ?? {};
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid collection ID." });
    }
    if (
      !Array.isArray(problemIds) ||
      problemIds.some((p) => typeof p !== "string")
    ) {
      return res.status(400).json({ error: "Invalid 'problemIds' array." });
    }
    await service.addProblems(id, problemIds);
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to add problems to collection." });
  }
}

export async function removeProblemFromCollection(
  req: Request<{ id: string; problemId: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid collection ID." });
    }
    await service.removeProblem(id, req.params.problemId);
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to remove problem." });
  }
}

export async function queueCollectionMissing(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid collection ID." });
    }
    const result = await service.queueMissing(id);
    res.json({
      message:
        result.enqueued > 0
          ? `Queued ${result.enqueued} missing pack problems for offline download.`
          : "All problems in this pack are already offline ready!",
      ...result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to queue pack problems." });
  }
}

export async function deleteCollection(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid collection ID." });
    }
    await service.delete(id);
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete collection." });
  }
}
