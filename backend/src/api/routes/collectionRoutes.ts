import { Router } from "express";
import {
  listCollections,
  listBuiltInTemplates,
  installBuiltInTemplate,
  createCollection,
  getCollection,
  addProblemsToCollection,
  addFilterToCollection,
  removeProblemFromCollection,
  queueCollectionMissing,
  deleteCollection,
} from "../controllers/collectionController";

const router = Router();

router.get("/", listCollections);
router.get("/templates", listBuiltInTemplates);
router.post("/templates/:templateId/install", installBuiltInTemplate);
router.post("/", createCollection);
router.get("/:id", getCollection);
router.post("/:id/problems", addProblemsToCollection);
router.post("/:id/from-filter", addFilterToCollection);
router.delete("/:id/problems/:problemId", removeProblemFromCollection);
router.post("/:id/queue", queueCollectionMissing);
router.delete("/:id", deleteCollection);

export default router;
