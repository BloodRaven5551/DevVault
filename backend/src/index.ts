import express from "express";
import cors from "cors";

import problemRoutes from "./api/routes/problemRoutes";
import bookmarkRoutes from "./api/routes/bookmarkRoutes";
import workspaceRoutes from "./api/routes/workspaceRoutes";
import analyticsRoutes from "./api/routes/analyticsRoutes";

import { initializeDatabase } from "./database/init";

const PORT = Number(process.env.PORT) || 3000;

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) {
    return true;
  }

  return (
    /^http:\/\/localhost(:\d+)?$/.test(origin) ||
    /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin) ||
    origin.startsWith("chrome-extension://")
  );
}

async function bootstrap() {
  try {
    await initializeDatabase();

    const app = express();

    app.use(
      cors({
        origin: (origin, callback) => {
          if (isAllowedOrigin(origin)) {
            callback(null, true);
          } else {
            callback(new Error(`Origin not allowed by CORS: ${origin}`));
          }
        },
      })
    );

    app.use(express.json({ limit: "2mb" }));

    app.use("/api/problems", problemRoutes);
    app.use("/api/bookmarks", bookmarkRoutes);
    app.use("/api/workspaces", workspaceRoutes);
    app.use("/api/analytics", analyticsRoutes);

    app.get("/", (_req, res) => {
      res.json({
        name: "DevVault Backend",
        version: "0.1.0",
        status: "running",
      });
    });

    const server = app.listen(PORT, "127.0.0.1", () => {
      console.log(`DevVault Backend running on http://localhost:${PORT}`);
    });

    const shutdown = () => {
      console.log("\nShutting down DevVault...");

      server.close(() => {
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start DevVault:", error);
    process.exit(1);
  }
}

bootstrap();
