import { Browser, chromium, Page } from "playwright";

export class BrowserManager {
  private static instance: BrowserManager;
  private browser: Browser | null = null;

  private constructor() {}

  static getInstance(): BrowserManager {
    if (!BrowserManager.instance) {
      BrowserManager.instance = new BrowserManager();
    }

    return BrowserManager.instance;
  }

  async initialize(): Promise<void> {
    if (this.browser) {
      return;
    }

    this.browser = await chromium.launch({
      headless: true,
    });

    console.log("🌐 Chromium launched.");
  }

  async newPage(): Promise<Page> {
    if (!this.browser) {
      throw new Error("Browser has not been initialized.");
    }

    return await this.browser.newPage();
  }

  async shutdown(): Promise<void> {
    if (!this.browser) {
      return;
    }

    await this.browser.close();
    this.browser = null;

    console.log("🌐 Chromium closed.");
  }
}