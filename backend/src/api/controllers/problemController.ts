import { Request, Response } from "express";
import { ProblemService } from "../../services/ProblemService";
import type { Example, ImportProblemInput } from "../../types/Problem";

const service = new ProblemService();

function isValidExamples(value: unknown): value is Example[] {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as Example).input === "string" &&
      typeof (item as Example).output === "string"
  );
}

function validateImportBody(body: unknown): string | null {
  if (typeof body !== "object" || body === null) {
    return "Request body must be a JSON object.";
  }

  const data = body as Partial<ImportProblemInput>;

  if (typeof data.provider !== "string" || !data.provider.trim()) {
    return "Missing or invalid 'provider'.";
  }

  if (
    typeof data.providerProblemId !== "string" ||
    !data.providerProblemId.trim()
  ) {
    return "Missing or invalid 'providerProblemId'.";
  }

  if (typeof data.title !== "string" || !data.title.trim()) {
    return "Missing or invalid 'title'.";
  }

  if (typeof data.statement !== "string" || !data.statement.trim()) {
    return "Missing or invalid 'statement'.";
  }

  if (data.examples !== undefined && !isValidExamples(data.examples)) {
    return "Invalid 'examples' array. Each example must have string 'input' and 'output'.";
  }

  if (
    data.tags !== undefined &&
    (!Array.isArray(data.tags) || data.tags.some((t) => typeof t !== "string"))
  ) {
    return "Invalid 'tags' array.";
  }

  if (data.rating !== undefined && typeof data.rating !== "number") {
    return "Invalid 'rating'. Expected a number.";
  }

  return null;
}

export async function getProblems(_req: Request, res: Response) {
  try {
    const problems = await service.getProblems();
    res.json(problems);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch problems",
    });
  }
}

export async function getCatalog(req: Request, res: Response) {
  try {
    const parseNum = (value: unknown): number | undefined => {
      if (value === undefined || value === "") return undefined;
      const n = Number(value);
      return Number.isFinite(n) ? n : undefined;
    };

    const result = await service.getCatalog({
      q: req.query.q ? String(req.query.q) : undefined,
      provider: req.query.provider ? String(req.query.provider) : undefined,
      minRating: parseNum(req.query.minRating),
      maxRating: parseNum(req.query.maxRating),
      offlineOnly: req.query.offlineOnly === "true",
      savedOnly: req.query.savedOnly === "true",
      page: parseNum(req.query.page),
      limit: parseNum(req.query.limit),
    });

    res.json(result);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch problem catalog.",
    });
  }
}

export async function refreshProblems(_req: Request, res: Response) {
  try {
    const result = await service.refreshProblems();

    res.status(200).json({
      message: `Synced ${result.syncedCount} problems from ${result.syncedProviders.join(", ") || "no providers"}.`,
      ...result,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to refresh problem cache.",
    });
  }
}

export async function importProblem(req: Request, res: Response) {
  try {
    const validationError = validateImportBody(req.body);

    if (validationError) {
      return res.status(400).json({
        error: validationError,
      });
    }

    const result = await service.importProblem(req.body as ImportProblemInput);

    res.status(result.created ? 201 : 200).json({
      message: result.created
        ? "Problem imported successfully."
        : "Problem updated successfully.",
      created: result.created,
      problem: result.problem,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to import problem.",
    });
  }
}

export async function searchProblems(req: Request, res: Response) {
  try {
    const query = String(req.query.q ?? "");

    if (!query.trim()) {
      return res.status(400).json({
        error: "Missing search query.",
      });
    }

    const problems = await service.search(query);

    res.json(problems);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to search problems.",
    });
  }
}

export async function getProblem(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { id } = req.params;

    const problem = await service.getProblem(id);

    if (!problem) {
      return res.status(404).json({
        error: "Problem not found.",
      });
    }

    res.json(problem);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to retrieve problem.",
    });
  }
}
