import { Router } from "express";
import {
  getSyncStatus,
  runSyncAll,
  getSubmitPayload,
  queueSubmitHandoff,
  getPendingSubmitHandoff,
  clearPendingSubmitHandoff,
} from "../controllers/syncController";

const router = Router();

router.get("/status", getSyncStatus);
router.post("/all", runSyncAll);
router.get("/submit-queue", getPendingSubmitHandoff);
router.post("/submit-queue/:id", queueSubmitHandoff);
router.delete("/submit-queue", clearPendingSubmitHandoff);
router.get("/solution/:id", getSubmitPayload);

export default router;
