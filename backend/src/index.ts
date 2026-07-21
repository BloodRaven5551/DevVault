import express from "express";
import cors from "cors";
import problemRoutes from "./api/routes/problemRoutes";
import { initializeDatabase } from "./database/init";
import bookmarkRoutes from "./api/routes/bookmarkRoutes";

initializeDatabase();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/problems", problemRoutes);
app.use("/api/bookmarks", bookmarkRoutes);

app.get("/", (_req, res) => {
  res.json({
    name: "DevVault Backend",
    version: "0.1.0",
    status: "running",
  });
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`🚀 DevVault Backend running on http://localhost:${PORT}`);
});