export type SubmissionVerdict = "AC" | "WA" | "TLE" | "RE" | "CE";

export interface SubmissionRecord {
    id: string;
    timestamp: string;
    language: string;
    verdict: SubmissionVerdict;
    passedCount: number;
    totalCount: number;
    maxTimeMs: number;
}

export interface WorkspaceNotes {
    user: string;
    insights: string[];
}

export interface WorkspaceStatus {
    solved: boolean;
    attempted: boolean;
}
