import path from "path";

export const DEFAULT_LANGUAGE = "cpp";

export const SOLUTION_FILE = "solution.cpp";
export const METADATA_FILE = "metadata.json";
export const NOTES_FILE = "notes.json";
export const SUBMISSIONS_FILE = "submissions.json";
export const PROBLEM_FILE = "problem.json";

export const TEMPLATE_DIRECTORY = path.join(
    __dirname,
    "templates"
);