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