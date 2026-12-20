"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExamResult } from "@/lib/types";
import {
  clearAllExamResults,
  deleteExamResultAt,
  getExamResults,
  inferResultKind,
  STORAGE_EVENT,
} from "@/lib/storage";
import TrendChart from "./TrendChart";
import DomainChart from "./DomainChart";
import {
  BarChartIcon,
  CheckCircleIcon,
  RotateCcwIcon,
  TrashIcon,
  XCircleIcon,
} from "./Icons";

type KindFilter = "all" | "exam" | "topic";

export default function ResultsClient() {
  const [results, setResults] = useState<ExamResult[]>([]);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const sync = () => {
      setResults([...getExamResults()].reverse());
    };
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const filtered = useMemo(() => {
    if (kindFilter === "all") return results;
    return results.filter((r) => inferResultKind(r) === kindFilter);
  }, [results, kindFilter]);

  const stats = useMemo(() => {
    if (filtered.length === 0) {
      return { avg: 0, best: 0, passed: 0 };
    }
    const avg = parseFloat(
      (filtered.reduce((s, r) => s + r.percentage, 0) / filtered.length).toFixed(2)
    );
    const best = Math.max(...filtered.map((r) => r.percentage));
    const passed = filtered.filter((r) => r.percentage >= 70).length;
    return { avg, best, passed };
  }, [filtered]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Performance Analytics</h1>
          <p className="text-sm text-[color:var(--muted)] mt-1">
            Track your mock exam scores, pass rate, and AWS domain readiness.
          </p>
        </div>

        {results.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-1.5">
                <span className="text-xs text-red-500 font-semibold">Clear all history?</span>
                <button
                  onClick={() => {
                    clearAllExamResults();
                    setResults([]);
                    setConfirmClear(false);
                  }}
                  className="text-xs font-bold text-red-500 hover:underline"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="text-xs text-[color:var(--muted)] hover:underline"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold transition-colors"
              >
                <TrashIcon className="w-3.5 h-3.5" />
                Clear History
              </button>
            )}
          </div>
        )}
      </div>

      {results.length === 0 ? (
        <div className="surface-card rounded-2xl py-20 px-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#ff9900]/12 text-[#ff9900] flex items-center justify-center mx-auto mb-4">
            <BarChartIcon className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold mb-2">No attempts recorded yet</h2>
          <p className="text-sm text-[color:var(--muted)] mb-6 max-w-md mx-auto">
            Complete a Practice Exam or Topic Drill to see your score trends and AWS domain breakdown here.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-semibold text-sm transition-colors"
            >
              Browse Practice Exams
            </Link>
            <Link
              href="/topic"
              className="px-5 py-2.5 rounded-xl border border-[color:var(--card-border)] hover:border-[#ff9900] font-medium text-sm transition-colors"
            >
              Browse Topics
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: `All (${results.length})` },
                {
                  key: "exam",
                  label: `Exams (${results.filter((r) => inferResultKind(r) === "exam").length})`,
                },
                {
                  key: "topic",
                  label: `Topics (${results.filter((r) => inferResultKind(r) === "topic").length})`,
                },
              ] as { key: KindFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setKindFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  kindFilter === tab.key
                    ? "bg-[#ff9900] text-[#1a2332] border-[#ff9900]"
                    : "bg-[color:var(--card)] text-[color:var(--muted)] border-[color:var(--card-border)] hover:border-[#ff9900]/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-4 text-center">
              <p className="text-2xl font-bold font-mono">{filtered.length}</p>
              <p className="text-xs text-[color:var(--muted)] mt-1">Attempts</p>
            </div>
            <div className="surface-card rounded-2xl p-4 text-center">
              <p className="text-2xl font-bold font-mono">{stats.avg}%</p>
              <p className="text-xs text-[color:var(--muted)] mt-1">Average Score</p>
            </div>
            <div className="surface-card rounded-2xl p-4 text-center">
              <p className="text-2xl font-bold font-mono text-[#ff9900]">{stats.best}%</p>
              <p className="text-xs text-[color:var(--muted)] mt-1">Best Score</p>
            </div>
            <div className="surface-card rounded-2xl p-4 text-center">
              <p className="text-2xl font-bold font-mono text-emerald-500">
                {stats.passed}/{filtered.length}
              </p>
              <p className="text-xs text-[color:var(--muted)] mt-1">Passed (≥70%)</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <TrendChart results={filtered} />
            <DomainChart results={filtered} />
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">Attempt History</h2>
            <div className="space-y-3">
              {filtered.map((r, idx) => {
                const kind = inferResultKind(r);
                const passed = r.percentage >= 70;
                const retryHref =
                  kind === "topic" ? `/topic/${r.examId}` : `/exam/${r.examId}`;
                const originalReversedIdx = results.indexOf(r);

                return (
                  <div
                    key={`${r.date}-${idx}`}
                    className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                            kind === "topic"
                              ? "bg-violet-500/12 text-violet-500"
                              : "bg-[#ff9900]/12 text-[#ff9900]"
                          }`}
                        >
                          {kind === "topic" ? "Topic" : "Exam"}
                        </span>
                        {r.mode && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[color:var(--card-elevated)] text-[color:var(--muted)] capitalize">
                            {r.mode}
                          </span>
                        )}
                        <span className="text-xs text-[color:var(--muted)]">
                          {new Date(r.date).toLocaleDateString()} ·{" "}
                          {new Date(r.date).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <h3 className="font-semibold text-base mt-1.5 truncate">{r.examTitle}</h3>

                      {r.domainScores && r.domainScores.length > 0 && (
                        <div className="flex gap-1.5 mt-2 flex-wrap">
                          {r.domainScores.map((ds) => (
                            <span
                              key={ds.domain}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] text-[color:var(--muted)] font-mono"
                            >
                              {ds.domain.split(" ")[0]} {ds.percentage}%
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-base font-bold font-mono">
                          {r.score}/{r.total}
                        </p>
                        <p
                          className={`inline-flex items-center gap-1 text-sm font-bold font-mono ${
                            passed ? "text-emerald-500" : "text-red-500"
                          }`}
                        >
                          {passed ? (
                            <CheckCircleIcon className="w-3.5 h-3.5" />
                          ) : (
                            <XCircleIcon className="w-3.5 h-3.5" />
                          )}
                          {r.percentage}%
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={retryHref}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[color:var(--card-border)] hover:border-[#ff9900] text-xs font-semibold transition-colors"
                        >
                          <RotateCcwIcon className="w-3.5 h-3.5" />
                          Retake
                        </Link>
                        <button
                          onClick={() => {
                            if (originalReversedIdx >= 0) {
                              setResults(deleteExamResultAt(originalReversedIdx));
                            }
                          }}
                          className="p-2 rounded-xl border border-[color:var(--card-border)] text-[color:var(--muted)] hover:text-red-500 hover:border-red-500/40 transition-colors"
                          title="Delete this attempt"
                          aria-label={`Delete attempt for ${r.examTitle}`}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
