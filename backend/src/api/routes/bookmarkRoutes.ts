import { Router } from "express";
import {
  getBookmarks,
  addBookmark,
  removeBookmark,
} from "../controllers/bookmarkController";

const router = Router();

router.get("/", getBookmarks);

router.post("/:id", addBookmark);

router.delete("/:id", removeBookmark);

export default router;