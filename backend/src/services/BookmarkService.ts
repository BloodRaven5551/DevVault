import { BookmarkRepository } from "../repositories/BookmarkRepository";
import type { Problem } from "../types/Problem";

export class BookmarkService {
  private repository = new BookmarkRepository();

  /**
   * Add a bookmark.
   */
  async addBookmark(problemId: string): Promise<void> {
    await this.repository.add(problemId);
  }

  /**
   * Remove a bookmark.
   */
  async removeBookmark(problemId: string): Promise<void> {
    await this.repository.remove(problemId);
  }

  /**
   * Return all bookmarked problems.
   */
  async getBookmarks(): Promise<Problem[]> {
    return await this.repository.getAll();
  }

  /**
   * Check whether a problem is bookmarked.
   */
  async isBookmarked(problemId: string): Promise<boolean> {
    return await this.repository.exists(problemId);
  }
}