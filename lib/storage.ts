"use client";

import { ExamResult, QuizKind, SavedQuizSession } from "./types";

const RESULTS_KEY = "examResults";
const SESSIONS_KEY = "awsQuizSessions";
export const STORAGE_EVENT = "aws-prep-storage-updated";

function notifyStorageChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }
}

export function inferResultKind(result: ExamResult): QuizKind {
  if (result.kind) return result.kind;
  return result.examTitle.toLowerCase().includes("topic") ? "topic" : "exam";
}

export function getExamResults(): ExamResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RESULTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExamResult(result: ExamResult): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getExamResults();
    existing.push(result);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(existing));
    notifyStorageChange();
  } catch {
    // ignore storage quota errors
  }
}

export function deleteExamResultAt(reversedIndex: number): ExamResult[] {
  if (typeof window === "undefined") return [];
  try {
    const existing = getExamResults();
    const actualIndex = existing.length - 1 - reversedIndex;
    if (actualIndex >= 0 && actualIndex < existing.length) {
      existing.splice(actualIndex, 1);
      localStorage.setItem(RESULTS_KEY, JSON.stringify(existing));
      notifyStorageChange();
    }
    return [...existing].reverse();
  } catch {
    return [];
  }
}

export function clearAllExamResults(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(RESULTS_KEY);
  notifyStorageChange();
}

export function getSessionKey(kind: QuizKind, examId: number): string {
  return `${kind}-${examId}`;
}

export function getAllSavedSessions(): Record<string, SavedQuizSession> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getSavedSession(kind: QuizKind, examId: number): SavedQuizSession | null {
  const all = getAllSavedSessions();
  return all[getSessionKey(kind, examId)] || null;
}

export function saveQuizSession(session: SavedQuizSession): void {
  if (typeof window === "undefined") return;
  try {
    const all = getAllSavedSessions();
    all[session.key] = session;
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
    notifyStorageChange();
  } catch {
    // ignore storage errors
  }
}

export function clearQuizSession(kind: QuizKind, examId: number): void {
  if (typeof window === "undefined") return;
  try {
    const all = getAllSavedSessions();
    const key = getSessionKey(kind, examId);
    if (all[key]) {
      delete all[key];
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
      notifyStorageChange();
    }
  } catch {
    // ignore storage errors
  }
}
