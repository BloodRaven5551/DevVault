import { Router } from "express";
import {
  getProblems,
  refreshProblems,
} from "../controllers/problemController";

const router = Router();

router.get("/", getProblems);

router.post("/refresh", refreshProblems);

export default router;