import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";

import problemRoutes from "./api/routes/problemRoutes";
import bookmarkRoutes from "./api/routes/bookmarkRoutes";
import workspaceRoutes from "./api/routes/workspaceRoutes";
import analyticsRoutes from "./api/routes/analyticsRoutes";
import queueRoutes from "./api/routes/queueRoutes";
import syncRoutes from "./api/routes/syncRoutes";
import collectionRoutes from "./api/routes/collectionRoutes";
import reviewRoutes from "./api/routes/reviewRoutes";

import { initializeDatabase } from "./database/init";

const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_DIST = path.resolve(process.cwd(), "..", "frontend", "dist");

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
    app.use("/api/queue", queueRoutes);
    app.use("/api/sync", syncRoutes);
    app.use("/api/collections", collectionRoutes);
    app.use("/api/reviews", reviewRoutes);

    app.get("/api/health", (_req, res) => {
      res.json({
        name: "DevVault Backend",
        version: "0.2.0",
        status: "running",
      });
    });

    const hasFrontendDist = fs.existsSync(path.join(FRONTEND_DIST, "index.html"));

    app.get("/", (req, res, next) => {
      const wantsHtml = (req.headers.accept ?? "").includes("text/html");
      if (hasFrontendDist && wantsHtml) {
        return next();
      }
      res.json({
        name: "DevVault Backend",
        version: "0.2.0",
        status: "running",
      });
    });

    if (hasFrontendDist) {
      app.use(express.static(FRONTEND_DIST));
      app.get("/{*splat}", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
          return next();
        }
        res.sendFile(path.join(FRONTEND_DIST, "index.html"));
      });
    }

    const server = app.listen(PORT, "127.0.0.1", () => {
      console.log(`DevVault running on http://127.0.0.1:${PORT}`);
      if (hasFrontendDist) {
        console.log(`Serving offline UI from ${FRONTEND_DIST}`);
      }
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
