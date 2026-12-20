import type { Metadata } from "next";
import ResultsClient from "../components/ResultsClient";

export const metadata: Metadata = {
  title: "Performance Analytics",
  description:
    "View your AWS Cloud Practitioner (CLF-C02) practice exam history, score trends, and domain-by-domain performance.",
  alternates: { canonical: "/results" },
  robots: { index: false, follow: true },
};

export default function ResultsPage() {
  return <ResultsClient />;
}
