import path from "path";

import { Problem } from "../../types/Problem";
import { FileManager } from "../utils/FileManager";
import { WorkspaceMetadata } from "../types/WorkspaceMetadata";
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

    /**
     * Returns the absolute path of a problem workspace.
     */
    public getWorkspacePath(problem: Problem): string {
        return path.join(
            WORKSPACE_ROOT,
            problem.provider.toLowerCase(),
            problem.providerProblemId
        );
    }

    /**
     * Returns the absolute path to solution.cpp inside the workspace.
     */
    public getSolutionPath(problem: Problem): string {
        return path.join(this.getWorkspacePath(problem), SOLUTION_FILE);
    }

    /**
     * Checks whether the workspace already exists.
     */
    public async workspaceExists(problem: Problem): Promise<boolean> {
        const workspaceDirectory = this.getWorkspacePath(problem);
        return this.fileManager.exists(workspaceDirectory);
    }

    /**
     * Creates a workspace for a problem.
     */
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

    /**
     * Ensures the workspace directory and required starter files exist.
     */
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

    /**
     * Updates only problem.json without touching user solution, notes,
     * metadata, or submission history.
     */
    public async updateProblemSnapshot(problem: Problem): Promise<void> {
        const workspaceDirectory = this.getWorkspacePath(problem);

        await this.fileManager.createDirectory(workspaceDirectory);
        await this.createProblemSnapshot(problem, workspaceDirectory);
    }

    public async loadSolution(problem: Problem): Promise<string> {
        await this.ensureWorkspace(problem);
        return this.fileManager.readFile(this.getSolutionPath(problem));
    }

    public async saveSolution(problem: Problem, code: string, language?: string): Promise<WorkspaceMetadata> {
        await this.ensureWorkspace(problem);
        await this.fileManager.writeFile(this.getSolutionPath(problem), code);

        const metadata = await this.loadMetadata(problem);
        const updated: WorkspaceMetadata = {
            ...metadata,
            lastEdited: new Date().toISOString(),
            language: language || metadata.language,
        };
        await this.saveMetadata(problem, updated);
        return updated;
    }

    public async loadMetadata(problem: Problem): Promise<WorkspaceMetadata> {
        await this.ensureWorkspace(problem);
        const metadataFile = path.join(this.getWorkspacePath(problem), METADATA_FILE);
        return this.fileManager.readJson<WorkspaceMetadata>(metadataFile);
    }

    public async saveMetadata(problem: Problem, metadata: WorkspaceMetadata): Promise<void> {
        const workspaceDirectory = this.getWorkspacePath(problem);
        await this.fileManager.createDirectory(workspaceDirectory);
        const metadataFile = path.join(workspaceDirectory, METADATA_FILE);
        await this.fileManager.writeJson(metadataFile, metadata);
    }

    public async loadNotes(problem: Problem): Promise<unknown> {
        await this.ensureWorkspace(problem);
        const notesFile = path.join(this.getWorkspacePath(problem), NOTES_FILE);
        return this.fileManager.readJson<unknown>(notesFile);
    }

    public async loadSubmissions(problem: Problem): Promise<unknown[]> {
        await this.ensureWorkspace(problem);
        const submissionsFile = path.join(this.getWorkspacePath(problem), SUBMISSIONS_FILE);
        return this.fileManager.readJson<unknown[]>(submissionsFile);
    }

    /**
     * Deletes a workspace.
     *
     * Implementation will be added later.
     */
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
