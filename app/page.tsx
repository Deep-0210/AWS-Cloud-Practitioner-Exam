import type { Metadata } from "next";
import { getAllExams } from "@/lib/exams";
import ExamCatalogClient from "./components/ExamCatalogClient";

const SITE_URL = "https://deep-aws-cloud-practitioner.vercel.app";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const exams = getAllExams();
  const totalQuestions = exams.reduce((sum, exam) => sum + exam.questionCount, 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "AWS Cloud Practitioner Practice Tests (CLF-C02)",
        url: SITE_URL,
        description:
          "Free AWS Certified Cloud Practitioner (CLF-C02) practice exams, topic drills, domain analytics, and revision notes.",
      },
      {
        "@type": "Course",
        name: "AWS Certified Cloud Practitioner (CLF-C02) Practice Exams",
        description: `${exams.length} full-length AWS CLF-C02 mock tests with ${totalQuestions} verified questions covering Cloud Concepts, Security & Compliance, Technology, and Billing & Pricing.`,
        provider: {
          "@type": "Organization",
          name: "AWS Cloud Practitioner Study Hub",
          url: SITE_URL,
        },
        isAccessibleForFree: true,
        educationalLevel: "Beginner / Foundational",
        url: SITE_URL,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="sr-only">
        Free AWS Certified Cloud Practitioner (CLF-C02) practice exams. Study with {exams.length}{" "}
        full-length mock tests and {totalQuestions} questions covering AWS core services, cloud
        concepts, security, pricing models, and the shared responsibility model. No sign-up
        required.
      </p>
      <ExamCatalogClient exams={exams} />
    </>
  );
}
