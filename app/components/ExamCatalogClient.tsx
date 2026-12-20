"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExamResult, SavedQuizSession } from "@/lib/types";
import {
  clearQuizSession,
  getAllSavedSessions,
  getExamResults,
  inferResultKind,
  STORAGE_EVENT,
} from "@/lib/storage";
import {
  AwardIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  PlayIcon,
  RotateCcwIcon,
  SearchIcon,
  SparklesIcon,
  TrashIcon,
} from "./Icons";

export interface ExamSummary {
  id: number;
  title: string;
  questionCount: number;
}

type StatusFilter = "all" | "not-started" | "in-progress" | "passed" | "retry";

export default function ExamCatalogClient({ exams }: { exams: ExamSummary[] }) {
  const [results, setResults] = useState<ExamResult[]>([]);
  const [sessions, setSessions] = useState<Record<string, SavedQuizSession>>({});
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setResults(getExamResults());
      setSessions(getAllSavedSessions());
      setHydrated(true);
    };
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const examStats = useMemo(() => {
    const map = new Map<
      number,
      { attempts: number; bestPct: number; lastPct: number; lastDate: string }
    >();
    for (const r of results) {
      if (inferResultKind(r) !== "exam") continue;
      const prev = map.get(r.examId);
      if (!prev) {
        map.set(r.examId, {
          attempts: 1,
          bestPct: r.percentage,
          lastPct: r.percentage,
          lastDate: r.date,
        });
      } else {
        map.set(r.examId, {
          attempts: prev.attempts + 1,
          bestPct: Math.max(prev.bestPct, r.percentage),
          lastPct: r.percentage,
          lastDate: r.date,
        });
      }
    }
    return map;
  }, [results]);

  const activeExamSessions = useMemo(() => {
    return Object.values(sessions)
      .filter((s) => s.kind === "exam")
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [sessions]);

  const totalQuestions = useMemo(
    () => exams.reduce((s, e) => s + e.questionCount, 0),
    [exams]
  );

  const summary = useMemo(() => {
    let passedCount = 0;
    let attemptedCount = 0;
    let sumBest = 0;
    for (const exam of exams) {
      const st = examStats.get(exam.id);
      if (st) {
        attemptedCount++;
        sumBest += st.bestPct;
        if (st.bestPct >= 70) passedCount++;
      }
    }
    const avgBest = attemptedCount > 0 ? Math.round(sumBest / attemptedCount) : 0;
    const examResultsOnly = results.filter((r) => inferResultKind(r) === "exam");
    const totalAnswered = examResultsOnly.reduce((s, r) => s + r.total, 0);

    // Pick smart recommendation
    const nextUnstarted = exams.find((e) => !examStats.has(e.id));
    const lowestRetry = exams
      .filter((e) => {
        const st = examStats.get(e.id);
        return st && st.bestPct < 70;
      })
      .sort((a, b) => (examStats.get(a.id)?.bestPct || 0) - (examStats.get(b.id)?.bestPct || 0))[0];

    return {
      passedCount,
      attemptedCount,
      avgBest,
      totalAnswered,
      recommended: nextUnstarted || lowestRetry || exams[0],
      recommendedReason: nextUnstarted
        ? "Next unattempted exam"
        : lowestRetry
        ? `Lowest score (${examStats.get(lowestRetry.id)?.bestPct}%)`
        : "Practice again",
    };
  }, [exams, examStats, results]);

  const counts = useMemo(() => {
    let notStarted = 0;
    let inProgress = 0;
    let passed = 0;
    let retry = 0;
    for (const exam of exams) {
      const session = sessions[`exam-${exam.id}`];
      const st = examStats.get(exam.id);
      if (session) inProgress++;
      if (!st && !session) notStarted++;
      else if (st && st.bestPct >= 70) passed++;
      else if (st && st.bestPct < 70) retry++;
    }
    return { all: exams.length, notStarted, inProgress, passed, retry };
  }, [exams, sessions, examStats]);

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams.filter((exam) => {
      if (q && !exam.title.toLowerCase().includes(q) && !String(exam.id).includes(q)) {
        return false;
      }
      const session = sessions[`exam-${exam.id}`];
      const st = examStats.get(exam.id);
      if (filter === "in-progress") return Boolean(session);
      if (filter === "not-started") return !st && !session;
      if (filter === "passed") return Boolean(st && st.bestPct >= 70);
      if (filter === "retry") return Boolean(st && st.bestPct < 70);
      return true;
    });
  }, [exams, query, filter, sessions, examStats]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero & Readiness Summary */}
      <section className="surface-card rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-15 blur-3xl"
          style={{ background: "radial-gradient(circle, #ff9900 0%, transparent 70%)" }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff9900]/10 border border-[#ff9900]/30 text-[#ff9900] text-xs font-semibold mb-3">
              <SparklesIcon className="w-3.5 h-3.5" />
              <span>AWS Certified Cloud Practitioner (CLF-C02)</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Practice Exams &amp; <span className="text-[#ff9900]">Study Hub</span>
            </h1>
            <p className="text-[color:var(--muted)] mt-2 text-sm sm:text-base">
              {exams.length} full-length mock tests with {totalQuestions.toLocaleString()} questions.
              Switch between timed Exam Mode and instant-feedback Practice Mode with auto-save.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-5">
              {hydrated && activeExamSessions.length > 0 ? (
                <Link
                  href={`/exam/${activeExamSessions[0].examId}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-semibold text-sm transition-colors shadow-md shadow-[#ff9900]/20"
                >
                  <PlayIcon className="w-4 h-4" />
                  <span>Resume {activeExamSessions[0].examTitle}</span>
                </Link>
              ) : (
                summary.recommended && (
                  <Link
                    href={`/exam/${summary.recommended.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-semibold text-sm transition-colors shadow-md shadow-[#ff9900]/20"
                  >
                    <PlayIcon className="w-4 h-4" />
                    <span>
                      Start {summary.recommended.title}
                    </span>
                  </Link>
                )
              )}
              <Link
                href="/topic"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[color:var(--card-border)] hover:border-[#ff9900] text-sm font-medium transition-colors"
              >
                <BookOpenIcon className="w-4 h-4 text-[#ff9900]" />
                <span>Topic Drills</span>
              </Link>
              <Link
                href="/notes"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[color:var(--card-border)] hover:border-[#ff9900] text-sm font-medium transition-colors"
              >
                <FileTextIcon className="w-4 h-4 text-[#ff9900]" />
                <span>Quick Revision</span>
              </Link>
            </div>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
            <div className="rounded-xl bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] p-3.5 sm:p-4 text-center min-w-[95px]">
              <p className="text-xl sm:text-2xl font-bold font-mono text-emerald-500">
                {hydrated ? `${summary.passedCount}/${exams.length}` : `0/${exams.length}`}
              </p>
              <p className="text-[11px] sm:text-xs text-[color:var(--muted)] mt-1">Exams Passed</p>
            </div>
            <div className="rounded-xl bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] p-3.5 sm:p-4 text-center min-w-[95px]">
              <p className="text-xl sm:text-2xl font-bold font-mono text-[#ff9900]">
                {hydrated && summary.attemptedCount > 0 ? `${summary.avgBest}%` : "—"}
              </p>
              <p className="text-[11px] sm:text-xs text-[color:var(--muted)] mt-1">Avg Best Score</p>
            </div>
            <div className="rounded-xl bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] p-3.5 sm:p-4 text-center min-w-[95px]">
              <p className="text-xl sm:text-2xl font-bold font-mono">
                {hydrated ? summary.totalAnswered : 0}
              </p>
              <p className="text-[11px] sm:text-xs text-[color:var(--muted)] mt-1">Qs Completed</p>
            </div>
          </div>
        </div>

        {/* Overall progress bar */}
        {hydrated && summary.attemptedCount > 0 && (
          <div className="mt-6 pt-5 border-t border-[color:var(--card-border)]">
            <div className="flex items-center justify-between text-xs text-[color:var(--muted)] mb-2">
              <span>Overall Exam Readiness ({summary.passedCount} of {exams.length} exams ≥ 70%)</span>
              <span className="font-mono font-semibold text-[color:var(--foreground)]">
                {Math.round((summary.passedCount / exams.length) * 100)}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[color:var(--card-border)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ff9900] to-emerald-500 transition-all duration-500"
                style={{ width: `${(summary.passedCount / exams.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Active In-Progress Sessions */}
      {hydrated && activeExamSessions.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[color:var(--muted)]">
            In Progress
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {activeExamSessions.map((session) => {
              const answered = Object.values(session.answers).filter((a) => a.length > 0).length;
              const total = session.shuffledQuestions.length;
              const minsLeft = Math.ceil(session.timeLeft / 60);
              return (
                <div
                  key={session.key}
                  className="surface-card rounded-xl p-4 border-l-4 border-l-[#ff9900] flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-[#ff9900]/15 text-[#ff9900] font-semibold">
                        {session.mode === "practice" ? "Practice" : "Exam"} Mode
                      </span>
                      <span className="text-xs text-[color:var(--muted)] font-mono">
                        {answered}/{total} answered
                      </span>
                    </div>
                    <h3 className="font-semibold mt-1 truncate">{session.examTitle}</h3>
                    <p className="text-xs text-[color:var(--muted)] mt-0.5">
                      {session.mode === "exam" ? `${minsLeft} min left · ` : ""}
                      Q{session.currentQ + 1} of {total}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/exam/${session.examId}`}
                      className="px-3.5 py-2 rounded-lg bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] text-xs font-bold transition-colors"
                    >
                      Resume
                    </Link>
                    <button
                      onClick={() => clearQuizSession("exam", session.examId)}
                      className="p-2 rounded-lg border border-[color:var(--card-border)] text-[color:var(--muted)] hover:text-red-500 hover:border-red-500/40 transition-colors"
                      title="Discard saved progress"
                      aria-label={`Discard saved progress for ${session.examTitle}`}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "not-started", label: "Not Started", count: counts.notStarted },
              { key: "in-progress", label: "In Progress", count: counts.inProgress },
              { key: "passed", label: "Passed", count: counts.passed },
              { key: "retry", label: "Needs Retry", count: counts.retry },
            ] as { key: StatusFilter; label: string; count: number }[]
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                  active
                    ? "bg-[#ff9900] text-[#1a2332] border-[#ff9900]"
                    : "bg-[color:var(--card)] text-[color:var(--muted)] border-[color:var(--card-border)] hover:border-[#ff9900]/50 hover:text-[color:var(--foreground)]"
                }`}
              >
                {tab.label} <span className="opacity-75 font-mono">({hydrated ? tab.count : tab.key === "all" ? exams.length : 0})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <SearchIcon className="w-4 h-4 text-[color:var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exam # or title..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] text-sm focus:outline-none focus:border-[#ff9900] transition-colors"
          />
        </div>
      </section>

      {/* Exam Grid */}
      {filteredExams.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="text-[color:var(--muted)] mb-3">No exams match your current filter.</p>
          <button
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="text-sm font-semibold text-[#ff9900] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredExams.map((exam) => {
            const st = hydrated ? examStats.get(exam.id) : undefined;
            const session = hydrated ? sessions[`exam-${exam.id}`] : undefined;
            const sessionAnswered = session
              ? Object.values(session.answers).filter((a) => a.length > 0).length
              : 0;
            const passed = st && st.bestPct >= 70;

            return (
              <Link
                key={exam.id}
                href={`/exam/${exam.id}`}
                className="card-gradient rounded-2xl p-5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl font-bold font-mono flex items-center justify-center text-sm transition-colors ${
                        passed
                          ? "bg-emerald-500/15 text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white"
                          : "bg-[#ff9900]/12 text-[#ff9900] group-hover:bg-[#ff9900] group-hover:text-[#1a2332]"
                      }`}
                    >
                      {String(exam.id).padStart(2, "0")}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {session && (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/12 text-blue-500 font-semibold border border-blue-500/25">
                          <PlayIcon className="w-2.5 h-2.5" />
                          {sessionAnswered}/{exam.questionCount}
                        </span>
                      )}
                      {st && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${
                            passed
                              ? "bg-emerald-500/12 text-emerald-500 border-emerald-500/25"
                              : "bg-amber-500/12 text-amber-500 border-amber-500/25"
                          }`}
                        >
                          {passed ? (
                            <CheckCircleIcon className="w-3 h-3" />
                          ) : (
                            <RotateCcwIcon className="w-3 h-3" />
                          )}
                          Best {st.bestPct}%
                        </span>
                      )}
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[color:var(--card-elevated)] text-[color:var(--muted)] font-mono font-medium">
                        {exam.questionCount}Q
                      </span>
                    </div>
                  </div>

                  <h2 className="font-semibold text-lg mt-3.5 group-hover:text-[#ff9900] transition-colors">
                    {exam.title}
                  </h2>

                  <div className="flex items-center gap-3 mt-2 text-xs text-[color:var(--muted)]">
                    <span className="inline-flex items-center gap-1">
                      <ClockIcon className="w-3.5 h-3.5" />
                      60 min
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <AwardIcon className="w-3.5 h-3.5" />
                      70% pass
                    </span>
                    {st && (
                      <>
                        <span>·</span>
                        <span>{st.attempts} {st.attempts === 1 ? "attempt" : "attempts"}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Card footer progress indicator */}
                <div className="mt-4 pt-3 border-t border-[color:var(--card-border)] flex items-center justify-between gap-3">
                  {session ? (
                    <>
                      <div className="flex-1 h-1.5 rounded-full bg-[color:var(--card-border)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${(sessionAnswered / exam.questionCount) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-blue-500">Resume →</span>
                    </>
                  ) : st ? (
                    <>
                      <div className="flex-1 h-1.5 rounded-full bg-[color:var(--card-border)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${passed ? "bg-emerald-500" : "bg-amber-500"}`}
                          style={{ width: `${Math.min(100, st.bestPct)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[color:var(--muted)] group-hover:text-[#ff9900]">
                        Retake →
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs text-[color:var(--muted)]">Exam &amp; Practice modes</span>
                      <span className="text-xs font-semibold text-[#ff9900] opacity-80 group-hover:opacity-100">
                        Start →
                      </span>
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
