import { Router } from "express";
import {
  getQueue,
  enqueueProblems,
  claimNextQueueItem,
  completeQueueItem,
  retryFailedQueue,
  resetStuckQueue,
  clearCompletedQueue,
  clearAllQueue,
  removeQueueItem,
} from "../controllers/queueController";

const router = Router();

router.get("/", getQueue);
router.post("/enqueue", enqueueProblems);
router.post("/next", claimNextQueueItem);
router.post("/retry-failed", retryFailedQueue);
router.post("/reset-stuck", resetStuckQueue);
router.post("/:id/complete", completeQueueItem);
router.delete("/completed", clearCompletedQueue);
router.delete("/:id", removeQueueItem);
router.delete("/", clearAllQueue);

export default router;
