export interface WorkspaceMetadata {
    createdAt: string;
    lastOpened: string;
    lastEdited: string;

    language: string;

    bookmarked: boolean;

    favorite: boolean;

    version: number;
}