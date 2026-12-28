import fs from "fs";
import path from "path";
import { db } from "./database";
import { all, run } from "./sqlite";

const REQUIRED_PROBLEM_COLUMNS: Array<{ name: string; type: string }> = [
  { name: "url", type: "TEXT" },
  { name: "time_limit", type: "TEXT" },
  { name: "memory_limit", type: "TEXT" },
  { name: "input_spec", type: "TEXT" },
  { name: "output_spec", type: "TEXT" },
  { name: "examples", type: "TEXT" },
  { name: "constraints", type: "TEXT" },
  { name: "note", type: "TEXT" },
  { name: "editorial", type: "TEXT" },
];

function execSql(sql: string): Promise<void> {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function migrateProblemsTable(): Promise<void> {
  const columns = await all<{ name: string }>("PRAGMA table_info(problems)");
  const existing = new Set(columns.map((column) => column.name));

  for (const column of REQUIRED_PROBLEM_COLUMNS) {
    if (!existing.has(column.name)) {
      await run(`ALTER TABLE problems ADD COLUMN ${column.name} ${column.type}`);
      console.log(`Added column problems.${column.name}`);
    }
  }

  await run(
    `
    UPDATE problems
    SET provider = LOWER(provider)
    WHERE provider != LOWER(provider)
    `
  );

  await run(
    `
    CREATE UNIQUE INDEX IF NOT EXISTS idx_provider_problem
    ON problems(provider, provider_problem_id)
    `
  );
}

export async function initializeDatabase(): Promise<void> {
  const localSchemaPath = path.join(__dirname, "schema.sql");
  const fallbackSchemaPath = path.join(
    process.cwd(),
    "src",
    "database",
    "schema.sql"
  );
  const schemaPath = fs.existsSync(localSchemaPath)
    ? localSchemaPath
    : fallbackSchemaPath;
  const schema = fs.readFileSync(schemaPath, "utf8");

  await execSql(schema);
  await migrateProblemsTable();

  console.log("Database initialized.");
}
