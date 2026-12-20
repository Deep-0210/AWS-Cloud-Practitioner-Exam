import type { MetadataRoute } from "next";
import { getAllExams } from "@/lib/exams";
import { getAllTopicExams } from "@/lib/topics";

const SITE_URL = "https://deep-aws-cloud-practitioner.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const exams = getAllExams();
  const topics = getAllTopicExams();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/topic`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/notes`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const examRoutes: MetadataRoute.Sitemap = exams.map((exam) => ({
    url: `${SITE_URL}/exam/${exam.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const topicRoutes: MetadataRoute.Sitemap = topics.map((topic) => ({
    url: `${SITE_URL}/topic/${topic.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...examRoutes, ...topicRoutes];
}
