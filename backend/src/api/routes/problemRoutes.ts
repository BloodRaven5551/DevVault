import { Router } from "express";
import {
  getCatalog,
  getProblems,
  getProblem,
  importProblem,
  refreshProblems,
  searchProblems,
} from "../controllers/problemController";

const router = Router();

router.get("/", getProblems);

router.get("/catalog", getCatalog);

router.get("/search", searchProblems);

router.post("/refresh", refreshProblems);

router.post("/import", importProblem);

router.get("/:id", getProblem);

export default router;
