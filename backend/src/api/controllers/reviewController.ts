import { Request, Response } from "express";
import { ReviewService, type ReviewGrade } from "../../services/ReviewService";

const service = new ReviewService();
const VALID_GRADES = new Set<ReviewGrade>(["again", "hard", "good", "easy"]);

export async function getReviews(_req: Request, res: Response) {
  try {
    res.json(await service.getState());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load review schedule." });
  }
}

export async function gradeReview(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const grade = req.body?.grade as ReviewGrade;
    if (!VALID_GRADES.has(grade)) {
      return res.status(400).json({
        error: "Invalid 'grade'. Expected again, hard, good, or easy.",
      });
    }
    const result = await service.grade(req.params.id, grade);
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to grade review." });
  }
}

export async function removeReview(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const state = await service.remove(req.params.id);
    res.json(state);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to remove problem from reviews." });
  }
}
