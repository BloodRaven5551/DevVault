import fs from "fs/promises";
import path from "path";

export class FileManager {
    /**
     * Checks whether a file or directory exists.
     */
    public async exists(filePath: string): Promise<boolean> {
        try {
            await fs.access(filePath);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Creates a directory recursively.
     */
    public async createDirectory(directory: string): Promise<void> {
        await fs.mkdir(directory, { recursive: true });
    }

    /**
     * Reads a text file.
     */
    public async readFile(filePath: string): Promise<string> {
        return fs.readFile(filePath, "utf-8");
    }

    /**
     * Writes a text file.
     */
    public async writeFile(
        filePath: string,
        content: string
    ): Promise<void> {
        await fs.writeFile(filePath, content, "utf-8");
    }

    /**
     * Reads JSON.
     */
    public async readJson<T>(filePath: string): Promise<T> {
        const content = await this.readFile(filePath);
        return JSON.parse(content) as T;
    }

    /**
     * Writes JSON with pretty formatting.
     */
    public async writeJson(
        filePath: string,
        data: unknown
    ): Promise<void> {
        await this.writeFile(
            filePath,
            JSON.stringify(data, null, 4)
        );
    }

    /**
     * Copies a file.
     */
    public async copyFile(
        source: string,
        destination: string
    ): Promise<void> {
        await fs.copyFile(source, destination);
    }

    /**
     * Deletes a directory recursively.
     */
    public async deleteDirectory(directory: string): Promise<void> {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    }
}

export default new FileManager();