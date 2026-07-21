import { Router } from "express";
import {
  getProblems,
  getProblem,
  refreshProblems,
  searchProblems,
} from "../controllers/problemController";

const router = Router();

router.get("/", getProblems);

router.get("/search", searchProblems);

router.get("/:id", getProblem);

router.post("/refresh", refreshProblems);

export default router;