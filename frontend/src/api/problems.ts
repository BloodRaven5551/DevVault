import { apiFetch } from "./client";
import type { Problem } from "../types/Problem";

export async function getProblems(): Promise<Problem[]> {
  return apiFetch<Problem[]>("/api/problems");
}

export async function getProblem(id: string): Promise<Problem> {
  return apiFetch<Problem>(`/api/problems/${id}`);
}