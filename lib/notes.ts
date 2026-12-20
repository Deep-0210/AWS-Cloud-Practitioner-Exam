import fs from "fs";
import path from "path";

export interface NoteSubsection {
  title: string;
  items: string[];
}

export interface NoteSection {
  id: string;
  title: string;
  items: string[];
  subsections: NoteSubsection[];
}

export interface StudyNotesData {
  quickRevision: NoteSection[];
  lastMinute: NoteSection[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseNotesMarkdown(content: string): NoteSection[] {
  const lines = content.split(/\r?\n/);
  const sections: NoteSection[] = [];
  let currentSection: NoteSection | null = null;
  let currentSubsection: NoteSubsection | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("## ")) {
      const title = line.replace(/^##\s+/, "").trim();
      currentSection = {
        id: slugify(title),
        title,
        items: [],
        subsections: [],
      };
      sections.push(currentSection);
      currentSubsection = null;
      continue;
    }

    if (line.startsWith("### ") && currentSection) {
      const subTitle = line.replace(/^###\s+/, "").trim();
      currentSubsection = {
        title: subTitle,
        items: [],
      };
      currentSection.subsections.push(currentSubsection);
      continue;
    }

    if ((line.startsWith("- ") || line.startsWith("* ") || /^\d+\.\s+/.test(line)) && currentSection) {
      const cleaned = line.replace(/^(?:[-*]|\d+\.)\s+/, "").trim();
      if (currentSubsection) {
        currentSubsection.items.push(cleaned);
      } else {
        currentSection.items.push(cleaned);
      }
    }
  }

  return sections;
}

export function getStudyNotes(): StudyNotesData {
  const root = process.cwd();
  const quickPath = path.join(root, "AWS-Cloud-Practitioner-Quick-Revision.md");
  const lastMinutePath = path.join(root, "AWS-Cloud-Practitioner-Last-Minute-Exam-Notes.md");

  const quickRevision = fs.existsSync(quickPath)
    ? parseNotesMarkdown(fs.readFileSync(quickPath, "utf-8"))
    : [];
  const lastMinute = fs.existsSync(lastMinutePath)
    ? parseNotesMarkdown(fs.readFileSync(lastMinutePath, "utf-8"))
    : [];

  return { quickRevision, lastMinute };
}
