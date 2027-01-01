import { Router } from "express";
import {
  getLanguages,
  getWorkspace,
  saveSolution,
  saveNotes,
  runSolution,
  getStressFiles,
  runStressTest,
  lintSolution,
  getHintStatus,
  generateHint,
} from "../controllers/workspaceController";

const router = Router();

router.get("/languages", getLanguages);
router.get("/hint-status", getHintStatus);
router.get("/:id", getWorkspace);
router.put("/:id/solution", saveSolution);
router.put("/:id/notes", saveNotes);
router.post("/:id/run", runSolution);
router.get("/:id/stress-files", getStressFiles);
router.post("/:id/stress", runStressTest);
router.post("/:id/lint", lintSolution);
router.post("/:id/hint", generateHint);

export default router;
