import fs from "fs/promises";
import path from "path";

import { getLanguageConfig } from "../../config/languages";
import { Problem } from "../../types/Problem";
import { FileManager } from "../utils/FileManager";
import { WorkspaceMetadata } from "../types/WorkspaceMetadata";
import type {
    SubmissionRecord,
    WorkspaceNotes,
    WorkspaceStatus,
} from "../types/WorkspaceFiles";
import { WORKSPACE_ROOT } from "../../config/workspace";

import {
    DEFAULT_LANGUAGE,
    METADATA_FILE,
    NOTES_FILE,
    PROBLEM_FILE,
    SOLUTION_FILE,
    SUBMISSIONS_FILE,
    TEMPLATE_DIRECTORY,
} from "../constants";

export class WorkspaceManager {
    private readonly fileManager = new FileManager();
    private templateCache: string | null = null;

    private async getDefaultSolutionTemplate(): Promise<string> {
        if (this.templateCache === null) {
            try {
                this.templateCache = await this.fileManager.readFile(
                    path.join(TEMPLATE_DIRECTORY, SOLUTION_FILE)
                );
            } catch {
                this.templateCache = "";
            }
        }
        return this.templateCache;
    }

    public getWorkspacePath(problem: Problem): string {
        return path.join(
            WORKSPACE_ROOT,
            problem.provider.toLowerCase(),
            problem.providerProblemId
        );
    }

    public getSolutionPath(problem: Problem, languageId?: string): string {
        const config = getLanguageConfig(languageId);
        return path.join(this.getWorkspacePath(problem), config.filename);
    }

    public async workspaceExists(problem: Problem): Promise<boolean> {
        return this.fileManager.exists(this.getWorkspacePath(problem));
    }

    /**
     * Scans workspace/ once and returns all existing "<provider>:<problemId>" keys.
     * Much faster than calling workspaceExists() on 15,000+ problems.
     */
    public async listExistingWorkspaceKeys(): Promise<Set<string>> {
        const keys = new Set<string>();
        try {
            const providers = await fs.readdir(WORKSPACE_ROOT, {
                withFileTypes: true,
            });
            for (const providerDir of providers) {
                if (!providerDir.isDirectory()) continue;
                const providerName = providerDir.name.toLowerCase();
                const fullProviderPath = path.join(WORKSPACE_ROOT, providerDir.name);
                const problemDirs = await fs.readdir(fullProviderPath, {
                    withFileTypes: true,
                });
                for (const probDir of problemDirs) {
                    if (probDir.isDirectory()) {
                        keys.add(`${providerName}:${probDir.name}`);
                    }
                }
            }
        } catch {
            // WORKSPACE_ROOT may not exist yet
        }
        return keys;
    }

    public async createWorkspace(problem: Problem): Promise<void> {
        if (await this.workspaceExists(problem)) {
            throw new Error("Workspace already exists.");
        }

        const workspaceDirectory = this.getWorkspacePath(problem);

        await this.fileManager.createDirectory(workspaceDirectory);

        await this.createSolution(workspaceDirectory);
        await this.createNotes(workspaceDirectory);
        await this.createSubmissionHistory(workspaceDirectory);

        await this.createMetadata(workspaceDirectory);
        await this.createProblemSnapshot(problem, workspaceDirectory);
    }

    public async ensureWorkspace(problem: Problem): Promise<void> {
        const workspaceDirectory = this.getWorkspacePath(problem);
        await this.fileManager.createDirectory(workspaceDirectory);

        if (!(await this.fileManager.exists(path.join(workspaceDirectory, SOLUTION_FILE)))) {
            await this.createSolution(workspaceDirectory);
        }
        if (!(await this.fileManager.exists(path.join(workspaceDirectory, NOTES_FILE)))) {
            await this.createNotes(workspaceDirectory);
        }
        if (!(await this.fileManager.exists(path.join(workspaceDirectory, SUBMISSIONS_FILE)))) {
            await this.createSubmissionHistory(workspaceDirectory);
        }
        if (!(await this.fileManager.exists(path.join(workspaceDirectory, METADATA_FILE)))) {
            await this.createMetadata(workspaceDirectory);
        }
        if (!(await this.fileManager.exists(path.join(workspaceDirectory, PROBLEM_FILE)))) {
            await this.createProblemSnapshot(problem, workspaceDirectory);
        }
    }

    public async updateProblemSnapshot(problem: Problem): Promise<void> {
        const workspaceDirectory = this.getWorkspacePath(problem);

        await this.fileManager.createDirectory(workspaceDirectory);
        await this.createProblemSnapshot(problem, workspaceDirectory);
    }

    public async loadSolution(problem: Problem, languageId?: string): Promise<string> {
        await this.ensureWorkspace(problem);
        const config = getLanguageConfig(languageId);
        const filePath = this.getSolutionPath(problem, config.id);
        if (!(await this.fileManager.exists(filePath))) {
            await this.fileManager.writeFile(filePath, config.starterCode);
        }
        return this.fileManager.readFile(filePath);
    }

    public async saveSolution(
        problem: Problem,
        code: string,
        language?: string
    ): Promise<WorkspaceMetadata> {
        await this.ensureWorkspace(problem);
        const config = getLanguageConfig(language);
        await this.fileManager.writeFile(
            this.getSolutionPath(problem, config.id),
            code
        );

        const metadata = await this.loadMetadata(problem);
        const updated: WorkspaceMetadata = {
            ...metadata,
            lastEdited: new Date().toISOString(),
            language: config.id,
        };
        await this.saveMetadata(problem, updated);
        return updated;
    }

    public async loadMetadata(problem: Problem): Promise<WorkspaceMetadata> {
        await this.ensureWorkspace(problem);
        const metadataFile = path.join(this.getWorkspacePath(problem), METADATA_FILE);
        return this.fileManager.readJson<WorkspaceMetadata>(metadataFile);
    }

    public async saveMetadata(
        problem: Problem,
        metadata: WorkspaceMetadata
    ): Promise<void> {
        const workspaceDirectory = this.getWorkspacePath(problem);
        await this.fileManager.createDirectory(workspaceDirectory);
        const metadataFile = path.join(workspaceDirectory, METADATA_FILE);
        await this.fileManager.writeJson(metadataFile, metadata);
    }

    public async loadNotes(problem: Problem): Promise<WorkspaceNotes> {
        await this.ensureWorkspace(problem);
        const notesFile = path.join(this.getWorkspacePath(problem), NOTES_FILE);
        try {
            const raw = await this.fileManager.readJson<Partial<WorkspaceNotes>>(notesFile);
            return {
                user: typeof raw.user === "string" ? raw.user : "",
                insights: Array.isArray(raw.insights) ? raw.insights : [],
            };
        } catch {
            return { user: "", insights: [] };
        }
    }

    public async saveNotes(
        problem: Problem,
        notes: WorkspaceNotes
    ): Promise<WorkspaceNotes> {
        await this.ensureWorkspace(problem);
        const notesFile = path.join(this.getWorkspacePath(problem), NOTES_FILE);
        const normalized: WorkspaceNotes = {
            user: notes.user,
            insights: Array.isArray(notes.insights) ? notes.insights : [],
        };
        await this.fileManager.writeJson(notesFile, normalized);
        return normalized;
    }

    public async loadSubmissions(problem: Problem): Promise<SubmissionRecord[]> {
        await this.ensureWorkspace(problem);
        const submissionsFile = path.join(
            this.getWorkspacePath(problem),
            SUBMISSIONS_FILE
        );
        try {
            const raw = await this.fileManager.readJson<unknown>(submissionsFile);
            return Array.isArray(raw) ? (raw as SubmissionRecord[]) : [];
        } catch {
            return [];
        }
    }

    public async appendSubmission(
        problem: Problem,
        record: SubmissionRecord
    ): Promise<SubmissionRecord[]> {
        const existing = await this.loadSubmissions(problem);
        const updated = [record, ...existing];
        const submissionsFile = path.join(
            this.getWorkspacePath(problem),
            SUBMISSIONS_FILE
        );
        await this.fileManager.writeJson(submissionsFile, updated);
        return updated;
    }

    /**
     * Reads solved/attempted status without creating missing workspaces.
     * - Solved: at least one AC entry in submissions.json
     * - Attempted: at least one submission OR solution.cpp differs from starter template
     */
    public async getStatus(problem: Problem): Promise<WorkspaceStatus> {
        const workspaceDirectory = this.getWorkspacePath(problem);
        if (!(await this.fileManager.exists(workspaceDirectory))) {
            return { solved: false, attempted: false };
        }

        let solved = false;
        let hasSubmissions = false;

        const submissionsFile = path.join(workspaceDirectory, SUBMISSIONS_FILE);
        if (await this.fileManager.exists(submissionsFile)) {
            try {
                const raw = await this.fileManager.readJson<unknown>(submissionsFile);
                if (Array.isArray(raw) && raw.length > 0) {
                    hasSubmissions = true;
                    solved = raw.some(
                        (entry) =>
                            typeof entry === "object" &&
                            entry !== null &&
                            (entry as SubmissionRecord).verdict === "AC"
                    );
                }
            } catch {
                // Ignore malformed JSON
            }
        }

        let hasEditedCode = false;
        const solutionFile = path.join(workspaceDirectory, SOLUTION_FILE);
        if (!hasSubmissions && (await this.fileManager.exists(solutionFile))) {
            try {
                const [code, template] = await Promise.all([
                    this.fileManager.readFile(solutionFile),
                    this.getDefaultSolutionTemplate(),
                ]);
                const normalizedCode = code.replace(/\r\n/g, "\n").trim();
                const normalizedTemplate = template.replace(/\r\n/g, "\n").trim();
                hasEditedCode =
                    normalizedCode.length > 0 &&
                    normalizedCode !== normalizedTemplate;
            } catch {
                // Ignore read error
            }
        }

        return {
            solved,
            attempted: solved || hasSubmissions || hasEditedCode,
        };
    }

    public async deleteWorkspace(problem: Problem): Promise<void> {
        // TODO: Implement
    }

    private async createSolution(workspaceDirectory: string): Promise<void> {
        await this.fileManager.copyFile(
            path.join(TEMPLATE_DIRECTORY, SOLUTION_FILE),
            path.join(workspaceDirectory, SOLUTION_FILE)
        );
    }

    private async createNotes(workspaceDirectory: string): Promise<void> {
        await this.fileManager.copyFile(
            path.join(TEMPLATE_DIRECTORY, NOTES_FILE),
            path.join(workspaceDirectory, NOTES_FILE)
        );
    }

    private async createSubmissionHistory(workspaceDirectory: string): Promise<void> {
        await this.fileManager.copyFile(
            path.join(TEMPLATE_DIRECTORY, SUBMISSIONS_FILE),
            path.join(workspaceDirectory, SUBMISSIONS_FILE)
        );
    }

    private async createMetadata(workspaceDirectory: string): Promise<void> {
        const now = new Date().toISOString();

        const metadata: WorkspaceMetadata = {
            createdAt: now,
            lastOpened: now,
            lastEdited: now,
            language: DEFAULT_LANGUAGE,
            bookmarked: false,
            favorite: false,
            version: 1,
        };

        await this.fileManager.writeJson(
            path.join(workspaceDirectory, METADATA_FILE),
            metadata
        );
    }

    private async createProblemSnapshot(
        problem: Problem,
        workspaceDirectory: string
    ): Promise<void> {
        await this.fileManager.writeJson(
            path.join(workspaceDirectory, PROBLEM_FILE),
            problem
        );
    }
}
