import { Router } from "express";
import {
  getWorkspace,
  saveSolution,
  saveNotes,
  runSolution,
} from "../controllers/workspaceController";

const router = Router();

router.get("/:id", getWorkspace);
router.put("/:id/solution", saveSolution);
router.put("/:id/notes", saveNotes);
router.post("/:id/run", runSolution);

export default router;
