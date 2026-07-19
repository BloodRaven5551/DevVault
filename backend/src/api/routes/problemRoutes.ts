import { Router } from "express";
import { getProblems } from "../controllers/problemController";

const router = Router();

router.get("/", getProblems);

export default router;