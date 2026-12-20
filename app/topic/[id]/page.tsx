import type { Metadata } from "next";
import { getTopicExam, getAllTopicExams } from "@/lib/topics";
import { notFound } from "next/navigation";
import QuizClient from "../../exam/[id]/QuizClient";

export function generateStaticParams() {
  const topics = getAllTopicExams();
  return topics.map((t) => ({ id: String(t.id) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const topic = getTopicExam(parseInt(id, 10));
  if (!topic) return { title: "Topic Not Found" };

  const cleanTitle = topic.title.replace(/^Topic \d+:\s*/, "");
  return {
    title: `${cleanTitle} – Topic Drill (${topic.questions.length} Questions)`,
    description: `Master ${cleanTitle} for AWS Certified Cloud Practitioner (CLF-C02) with ${topic.questions.length} targeted practice questions and explanations.`,
    alternates: { canonical: `/topic/${topic.id}` },
  };
}

export default async function TopicExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exam = getTopicExam(parseInt(id, 10));
  if (!exam) notFound();

  return <QuizClient exam={exam} />;
}
