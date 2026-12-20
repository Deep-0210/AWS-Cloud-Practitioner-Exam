import type { Metadata } from "next";
import { getExam } from "@/lib/exams";
import { notFound } from "next/navigation";
import QuizClient from "./QuizClient";

export function generateStaticParams() {
  return Array.from({ length: 23 }, (_, i) => ({ id: String(i + 1) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const exam = getExam(parseInt(id, 10));
  if (!exam) return { title: "Exam Not Found" };

  return {
    title: `${exam.title} (${exam.questions.length} Questions)`,
    description: `Take AWS Cloud Practitioner (CLF-C02) ${exam.title} with ${exam.questions.length} questions in timed Exam Mode or instant-feedback Practice Mode.`,
    alternates: { canonical: `/exam/${exam.id}` },
  };
}

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exam = getExam(parseInt(id, 10));
  if (!exam) notFound();

  return <QuizClient exam={exam} />;
}
