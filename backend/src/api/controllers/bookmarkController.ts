import { Request, Response } from "express";
import { BookmarkService } from "../../services/BookmarkService";

const service = new BookmarkService();

/**
 * GET /api/bookmarks
 */
export async function getBookmarks(_req: Request, res: Response) {
  try {
    const bookmarks = await service.getBookmarks();

    res.json(bookmarks);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch bookmarks.",
    });
  }
}

/**
 * POST /api/bookmarks/:id
 */
export async function addBookmark(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { id } = req.params;

    await service.addBookmark(id);

    res.status(201).json({
      message: "Bookmark added successfully.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to add bookmark.",
    });
  }
}

/**
 * DELETE /api/bookmarks/:id
 */
export async function removeBookmark(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { id } = req.params;

    await service.removeBookmark(id);

    res.status(200).json({
      message: "Bookmark removed successfully.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to remove bookmark.",
    });
  }
}