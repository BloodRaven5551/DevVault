import { apiFetch } from "./client";
import type { Problem } from "../types/Problem";

export async function getProblems(): Promise<Problem[]> {
  return apiFetch<Problem[]>("/api/problems");
}