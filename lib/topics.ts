import fs from "fs";
import path from "path";
import { Exam } from "./types";
import { parseQuizMarkdown } from "./markdownQuiz";

const TOPICS_DIR = path.join(
  process.cwd(),
  "AWS-Certified-Cloud-Practitioner-Notes/topic-wise-exam"
);

export function getTopicExam(id: number): Exam | null {
  const filePath = path.join(TOPICS_DIR, `topic-${id}.md`);
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, "utf-8");
  return parseQuizMarkdown(content, id, "topic", `Topic ${id}`);
}

export function getAllTopicExams(): { id: number; title: string; questionCount: number }[] {
  const topics: { id: number; title: string; questionCount: number }[] = [];
  for (let i = 1; i <= 14; i++) {
    const topic = getTopicExam(i);
    if (topic && topic.questions.length > 0) {
      topics.push({ id: topic.id, title: topic.title, questionCount: topic.questions.length });
    }
  }
  return topics;
}
