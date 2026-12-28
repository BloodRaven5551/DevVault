import { Router } from "express";
import {
  getProblems,
  getProblem,
  importProblem,
  refreshProblems,
  searchProblems,
} from "../controllers/problemController";

const router = Router();

router.get("/", getProblems);

router.get("/search", searchProblems);

router.post("/refresh", refreshProblems);

router.post("/import", importProblem);

router.get("/:id", getProblem);

export default router;
