import { Exam, Question, QuizKind } from "./types";
import { classifyDomain } from "./domains";

function extractExplanation(block: string): string | undefined {
  const detailsMatch = block.match(/<details[\s\S]*?<\/summary>([\s\S]*?)<\/details>/i);
  if (!detailsMatch) return undefined;

  const inner = detailsMatch[1]
    .replace(/Correct [Aa]nswer:\s*[^\r\n<]+/gi, "")
    .replace(/\r/g, "");

  const lines = inner
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      if (/^Explanation:\s*$/i.test(line)) return false;
      if (/^Reference:\s*<https?:\/\/[^>]+>$/i.test(line)) return false;
      if (/^Explanation:\s*<https?:\/\/[^>]+>$/i.test(line)) return false;
      return true;
    })
    .map((line) =>
      line
        .replace(/^Explanation:\s*/i, "")
        .replace(/^Reference:\s*/i, "Reference: ")
        .replace(/<((https?:\/\/)[^>]+)>/g, "$1")
    );

  if (lines.length === 0) return undefined;
  return lines.join("\n");
}

export function parseQuizMarkdown(
  content: string,
  id: number,
  kind: QuizKind,
  fallbackTitle: string
): Exam {
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : fallbackTitle;

  const questions: Question[] = [];
  const questionBlocks = content.split(/\r?\n(?=\d+\.\s)/);

  for (const block of questionBlocks) {
    const qMatch = block.match(/^(\d+)\.\s+([\s\S]*?)(?=\r?\n\s+-\s+[A-E]\.)/);
    if (!qMatch) continue;

    const qId = kind === "topic" ? parseInt(qMatch[1], 10) : questions.length + 1;
    const qText = qMatch[2].trim().replace(/<br\s*\/?>/g, " ").replace(/\s+/g, " ");

    const options: { label: string; text: string }[] = [];
    const optionRegex = /-\s+([A-E])\.\s+(.+)/g;
    let optMatch;
    while ((optMatch = optionRegex.exec(block)) !== null) {
      options.push({ label: optMatch[1], text: optMatch[2].trim() });
    }

    const answerMatch = block.match(/Correct [Aa]nswer:\s*([^\r\n<]+)/i);
    let correctAnswers: string[] = [];
    if (answerMatch) {
      const raw = answerMatch[1].replace(/and/gi, ",").trim();
      const split = raw
        .split(/[,\s]+/)
        .map((a) => a.trim().toUpperCase())
        .filter((a) => /^[A-E]$/.test(a));
      if (split.length > 1 || raw.includes(",") || raw.includes(" ")) {
        correctAnswers = split;
      } else {
        correctAnswers = raw
          .replace(/[^A-Ea-e]/g, "")
          .toUpperCase()
          .split("")
          .filter((a) => /^[A-E]$/.test(a));
      }
    }

    if (options.length > 0 && correctAnswers.length > 0) {
      const optionsText = options.map((o) => o.text).join(" ");
      const explanation = extractExplanation(block);
      questions.push({
        id: qId,
        text: qText,
        options,
        correctAnswers,
        isMultiple: correctAnswers.length > 1,
        domain: classifyDomain(qText, optionsText),
        ...(explanation ? { explanation } : {}),
      });
    }
  }

  return { id, title, kind, questions };
}
