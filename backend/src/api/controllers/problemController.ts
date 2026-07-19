import { Request, Response } from "express";
import { CodeforcesProvider } from "../../providers/codeforces/CodeforcesProvider";

const provider = new CodeforcesProvider();

export async function getProblems(_req: Request, res: Response) {
  try {
    const problems = await provider.getProblems();
    res.json(problems);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to fetch problems",
    });
  }
}