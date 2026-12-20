import { BookOpenIcon } from "./Icons";

export default function ExplanationBox({ explanation }: { explanation?: string }) {
  if (!explanation) return null;

  const lines = explanation
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  return (
    <div className="mt-4 rounded-xl p-4 bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#ff9900]">
        <BookOpenIcon className="w-3.5 h-3.5" />
        <span>Guidance &amp; Explanation</span>
      </div>
      <div className="space-y-1 text-xs sm:text-sm text-[color:var(--muted)] leading-relaxed">
        {lines.map((line, idx) => {
          const clean = line.replace(/^[-*]\s+/, "");
          const isNote = clean.startsWith("CLF-C02 Note:");
          return (
            <p
              key={idx}
              className={
                isNote
                  ? "text-amber-600 dark:text-amber-400 font-medium pt-0.5"
                  : ""
              }
            >
              {line.startsWith("- ") || line.startsWith("* ") ? `• ${clean}` : clean}
            </p>
          );
        })}
      </div>
    </div>
  );
}
