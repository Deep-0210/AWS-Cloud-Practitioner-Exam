import type { Metadata } from "next";
import { getAllTopicExams } from "@/lib/topics";
import TopicCatalogClient from "../components/TopicCatalogClient";

export const metadata: Metadata = {
  title: "Topic-Wise Practice Drills",
  description:
    "Practice AWS Certified Cloud Practitioner (CLF-C02) questions by topic: IAM, EC2, S3, VPC, Databases, Security, Billing & Pricing, and Cloud Concepts.",
  alternates: { canonical: "/topic" },
};

export default function TopicsPage() {
  const topics = getAllTopicExams();
  return <TopicCatalogClient topics={topics} />;
}
