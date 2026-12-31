import { Router } from "express";
import {
  getReviews,
  gradeReview,
  removeReview,
} from "../controllers/reviewController";

const router = Router();

router.get("/", getReviews);
router.post("/:id/grade", gradeReview);
router.delete("/:id", removeReview);

export default router;
