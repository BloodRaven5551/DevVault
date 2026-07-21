import { Router } from "express";
import {
  getProblems,
  refreshProblems,
  searchProblems,
} from "../controllers/problemController";

const router = Router();

router.get("/", getProblems);

router.get("/search", searchProblems);

router.post("/refresh", refreshProblems);

export default router;