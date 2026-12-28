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
     *
     * Example:
     * workspace/codeforces/2247F
     */
    public getWorkspacePath(problem: Problem): string {
        return path.join(
            WORKSPACE_ROOT,
            problem.provider.toLowerCase(),
            problem.providerProblemId
        );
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
     * Updates only problem.json without touching user solution, notes,
     * metadata, or submission history.
     */
    public async updateProblemSnapshot(problem: Problem): Promise<void> {
        const workspaceDirectory = this.getWorkspacePath(problem);

        await this.fileManager.createDirectory(workspaceDirectory);
        await this.createProblemSnapshot(problem, workspaceDirectory);
    }

    /**
     * Deletes a workspace.
     *
     * Implementation will be added later.
     */
    public async deleteWorkspace(problem: Problem): Promise<void> {
        // TODO: Implement
    }

    /**
     * Reads workspace metadata.
     *
     * Implementation will be added later.
     */
    public async loadMetadata(problem: Problem) {
        // TODO: Implement
    }

    /**
     * Saves workspace metadata.
     *
     * Implementation will be added later.
     */
    public async saveMetadata(problem: Problem): Promise<void> {
        // TODO: Implement
    }

    /**
     * Copies solution.cpp into the workspace.
     */
    private async createSolution(
        workspaceDirectory: string
    ): Promise<void> {
        const templateFile = path.join(
            TEMPLATE_DIRECTORY,
            SOLUTION_FILE
        );

        const destinationFile = path.join(
            workspaceDirectory,
            SOLUTION_FILE
        );

        await this.fileManager.copyFile(
            templateFile,
            destinationFile
        );
    }

    /**
     * Copies notes.json into the workspace.
     */
    private async createNotes(
        workspaceDirectory: string
    ): Promise<void> {
        const templateFile = path.join(
            TEMPLATE_DIRECTORY,
            NOTES_FILE
        );

        const destinationFile = path.join(
            workspaceDirectory,
            NOTES_FILE
        );

        await this.fileManager.copyFile(
            templateFile,
            destinationFile
        );
    }

    /**
     * Copies submissions.json into the workspace.
     */
    private async createSubmissionHistory(
        workspaceDirectory: string
    ): Promise<void> {
        const templateFile = path.join(
            TEMPLATE_DIRECTORY,
            SUBMISSIONS_FILE
        );

        const destinationFile = path.join(
            workspaceDirectory,
            SUBMISSIONS_FILE
        );

        await this.fileManager.copyFile(
            templateFile,
            destinationFile
        );
    }

    /**
     * Creates metadata.json.
     */
    private async createMetadata(
        workspaceDirectory: string
    ): Promise<void> {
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

        const metadataFile = path.join(
            workspaceDirectory,
            METADATA_FILE
        );

        await this.fileManager.writeJson(
            metadataFile,
            metadata
        );
    }

    /**
     * Creates or overwrites problem.json.
     */
    private async createProblemSnapshot(
        problem: Problem,
        workspaceDirectory: string
    ): Promise<void> {
        const problemFile = path.join(
            workspaceDirectory,
            PROBLEM_FILE
        );

        await this.fileManager.writeJson(
            problemFile,
            problem
        );
    }
}
