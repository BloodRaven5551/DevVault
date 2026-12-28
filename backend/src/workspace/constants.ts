import fs from "fs";
import path from "path";

export const DEFAULT_LANGUAGE = "cpp";

export const SOLUTION_FILE = "solution.cpp";
export const METADATA_FILE = "metadata.json";
export const NOTES_FILE = "notes.json";
export const SUBMISSIONS_FILE = "submissions.json";
export const PROBLEM_FILE = "problem.json";

const localTemplateDir = path.join(__dirname, "templates");
const fallbackTemplateDir = path.join(
    process.cwd(),
    "src",
    "workspace",
    "templates"
);

export const TEMPLATE_DIRECTORY = fs.existsSync(localTemplateDir)
    ? localTemplateDir
    : fallbackTemplateDir;
