import type { Metadata } from "next";
import { getStudyNotes } from "@/lib/notes";
import NotesClient from "../components/NotesClient";

export const metadata: Metadata = {
  title: "AWS CLF-C02 Quick Revision & Last-Minute Notes",
  description:
    "Searchable AWS Certified Cloud Practitioner (CLF-C02) cheat sheets, core service summaries, pricing comparisons, and last-minute exam revision notes.",
  alternates: { canonical: "/notes" },
};

export default function NotesPage() {
  const data = getStudyNotes();
  return <NotesClient data={data} />;
}
