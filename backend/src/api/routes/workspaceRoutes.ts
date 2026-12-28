import { Router } from "express";
import {
  getWorkspace,
  saveSolution,
  runSolution,
} from "../controllers/workspaceController";

const router = Router();

router.get("/:id", getWorkspace);
router.put("/:id/solution", saveSolution);
router.post("/:id/run", runSolution);

export default router;
