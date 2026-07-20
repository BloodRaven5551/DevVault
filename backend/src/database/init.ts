import fs from "fs";
import path from "path";
import { db } from "./database";

export function initializeDatabase() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  db.exec(schema, (err) => {
    if (err) {
      console.error("Failed to initialize database:", err);
      return;
    }

    console.log("Database initialized.");
  });
}