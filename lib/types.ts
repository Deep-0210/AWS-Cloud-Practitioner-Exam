export type QuizKind = "exam" | "topic";
export type QuizMode = "exam" | "practice";

export interface Question {
  id: number;
  text: string;
  options: { label: string; text: string }[];
  correctAnswers: string[]; // e.g. ["A", "B"]
  isMultiple: boolean;
  domain: string;
  explanation?: string;
}

export interface Exam {
  id: number;
  title: string;
  kind?: QuizKind;
  questions: Question[];
}

export interface DomainScore {
  domain: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface ExamResult {
  id?: string;
  examId: number;
  examTitle: string;
  kind?: QuizKind;
  mode?: QuizMode;
  score: number;
  total: number;
  percentage: number;
  date: string;
  durationSeconds?: number;
  answers: Record<number, string[]>;
  domainScores?: DomainScore[];
}

export interface SavedQuizSession {
  key: string; // e.g. "exam-1" or "topic-3"
  kind: QuizKind;
  examId: number;
  examTitle: string;
  mode: QuizMode;
  shuffledQuestions: Question[];
  answers: Record<number, string[]>;
  skipped: number[];
  revealed: number[];
  bookmarked: number[];
  eliminated: Record<number, string[]>;
  currentQ: number;
  timeLeft: number;
  totalSeconds: number;
  updatedAt: string;
}
