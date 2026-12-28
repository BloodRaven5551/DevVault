import { Router } from "express";
import {
  getSyncStatus,
  runSyncAll,
  getSubmitPayload,
} from "../controllers/syncController";

const router = Router();

router.get("/status", getSyncStatus);
router.post("/all", runSyncAll);
router.get("/solution/:id", getSubmitPayload);

export default router;
