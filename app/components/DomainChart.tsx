"use client";

import { ExamResult } from "@/lib/types";

const DOMAIN_COLORS: Record<string, { bar: string; text: string }> = {
  "Cloud Concepts": { bar: "bg-blue-500", text: "text-blue-500" },
  "Security & Compliance": { bar: "bg-rose-500", text: "text-rose-500" },
  Technology: { bar: "bg-violet-500", text: "text-violet-500" },
  "Billing & Pricing": { bar: "bg-emerald-500", text: "text-emerald-500" },
};

export default function DomainChart({ results }: { results: ExamResult[] }) {
  const agg: Record<string, { correct: number; total: number }> = {};
  for (const r of results) {
    if (!r.domainScores) continue;
    for (const ds of r.domainScores) {
      if (!agg[ds.domain]) agg[ds.domain] = { correct: 0, total: 0 };
      agg[ds.domain].correct += ds.correct;
      agg[ds.domain].total += ds.total;
    }
  }

  const domains = Object.entries(agg).map(([domain, { correct, total }]) => ({
    domain,
    correct,
    total,
    pct: parseFloat(((correct / total) * 100).toFixed(2)),
  }));

  if (domains.length === 0) return null;

  domains.sort((a, b) => b.pct - a.pct);
  const weakest = domains[domains.length - 1];

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-bold">Performance by AWS Domain</h3>
        {weakest && weakest.pct < 75 && (
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/12 text-amber-500 font-medium">
            Focus area: {weakest.domain} ({weakest.pct}%)
          </span>
        )}
      </div>

      <div className="space-y-4">
        {domains.map((d) => {
          const colors = DOMAIN_COLORS[d.domain] || {
            bar: "bg-slate-500",
            text: "text-slate-400",
          };
          return (
            <div key={d.domain}>
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-sm font-semibold ${colors.text}`}>{d.domain}</span>
                <span className="text-sm font-bold font-mono">
                  {d.pct}%{" "}
                  <span className="text-[color:var(--muted)] font-normal text-xs">
                    ({d.correct}/{d.total})
                  </span>
                </span>
              </div>
              <div className="w-full bg-[color:var(--card-border)] rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-2.5 rounded-full transition-all duration-700 ${colors.bar}`}
                  style={{ width: `${d.pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
