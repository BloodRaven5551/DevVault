import { Router } from "express";
import {
  listCollections,
  createCollection,
  getCollection,
  addProblemsToCollection,
  removeProblemFromCollection,
  queueCollectionMissing,
  deleteCollection,
} from "../controllers/collectionController";

const router = Router();

router.get("/", listCollections);
router.post("/", createCollection);
router.get("/:id", getCollection);
router.post("/:id/problems", addProblemsToCollection);
router.delete("/:id/problems/:problemId", removeProblemFromCollection);
router.post("/:id/queue", queueCollectionMissing);
router.delete("/:id", deleteCollection);

export default router;
