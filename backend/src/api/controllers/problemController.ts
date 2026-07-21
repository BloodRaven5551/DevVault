import { Request, Response } from "express";
import { ProblemService } from "../../services/ProblemService";

const service = new ProblemService();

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

export async function refreshProblems(_req: Request, res: Response) {
  try {
    await service.refreshProblems();

    res.status(200).json({
      message: "Problem cache refreshed successfully.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to refresh problem cache.",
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