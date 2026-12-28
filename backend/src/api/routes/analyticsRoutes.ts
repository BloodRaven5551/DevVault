import { Router } from "express";
import {
  getAnalytics,
  syncCodeforcesHandle,
} from "../controllers/analyticsController";

const router = Router();

router.get("/", getAnalytics);
router.post("/sync", syncCodeforcesHandle);

export default router;
