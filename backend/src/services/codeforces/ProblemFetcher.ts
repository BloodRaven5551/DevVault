import { BrowserManager } from "./BrowserManager";

export class ProblemFetcher {
  async test(): Promise<void> {
    const page = await BrowserManager.getInstance().newPage();

    try {
      await page.goto(
        "https://codeforces.com/problemset/problem/71/A",
        {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        }
      );

      console.log("Page Title:", await page.title());

      console.log("Current URL:", page.url());

      const title = await page.locator(".title").textContent();

      console.log("Problem Title:", title);
    } finally {
      await page.close();
    }
  }
}