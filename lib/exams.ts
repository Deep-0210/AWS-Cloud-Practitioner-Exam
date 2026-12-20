import fs from "fs";
import path from "path";
import { Exam } from "./types";
import { parseQuizMarkdown } from "./markdownQuiz";

const EXAMS_DIR = path.join(
  process.cwd(),
  "AWS-Certified-Cloud-Practitioner-Notes/practice-exam"
);

export function getExam(id: number): Exam | null {
  const filePath = path.join(EXAMS_DIR, `practice-exam-${id}.md`);
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, "utf-8");
  return parseQuizMarkdown(content, id, "exam", `Practice Exam ${id}`);
}

export function getAllExams(): { id: number; title: string; questionCount: number }[] {
  const exams: { id: number; title: string; questionCount: number }[] = [];
  for (let i = 1; i <= 23; i++) {
    const exam = getExam(i);
    if (exam) {
      exams.push({ id: exam.id, title: exam.title, questionCount: exam.questions.length });
    }
  }
  return exams;
}
