"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DomainScore, Question, QuizKind, QuizMode } from "@/lib/types";
import ExplanationBox from "@/app/components/ExplanationBox";
import {
  AwardIcon,
  BarChartIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  FlagIcon,
  RotateCcwIcon,
  XCircleIcon,
} from "@/app/components/Icons";

export const DOMAIN_BADGE_COLORS: Record<string, string> = {
  "Cloud Concepts": "bg-blue-500/12 text-blue-500 border-blue-500/25",
  "Security & Compliance": "bg-rose-500/12 text-rose-500 border-rose-500/25",
  Technology: "bg-violet-500/12 text-violet-500 border-violet-500/25",
  "Billing & Pricing": "bg-emerald-500/12 text-emerald-500 border-emerald-500/25",
};

export const DOMAIN_BAR_COLORS: Record<string, string> = {
  "Cloud Concepts": "bg-blue-500",
  "Security & Compliance": "bg-rose-500",
  Technology: "bg-violet-500",
  "Billing & Pricing": "bg-emerald-500",
};

interface QuizReviewProps {
  examTitle: string;
  kind: QuizKind;
  mode: QuizMode;
  questions: Question[];
  answers: Record<number, string[]>;
  revealed: Set<number>;
  bookmarked: Set<number>;
  domainScores: DomainScore[];
  score: number;
  durationSeconds?: number;
  onRetakeFull: () => void;
  onRetryIncorrect: (incorrectQuestions: Question[]) => void;
}

type ReviewFilter = "all" | "incorrect" | "correct" | "skipped" | "flagged";

function isQuestionCorrect(
  q: Question,
  answers: Record<number, string[]>,
  mode: QuizMode,
  revealed: Set<number>
): boolean {
  if (mode === "practice" && !revealed.has(q.id)) return false;
  const userAns = [...(answers[q.id] || [])].sort().join(",");
  return userAns === [...q.correctAnswers].sort().join(",");
}

function formatDuration(sec?: number): string {
  if (sec === undefined || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

export default function QuizReview({
  examTitle,
  kind,
  mode,
  questions,
  answers,
  revealed,
  bookmarked,
  domainScores,
  score,
  durationSeconds,
  onRetakeFull,
  onRetryIncorrect,
}: QuizReviewProps) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [viewLayout, setViewLayout] = useState<"single" | "list">("single");
  const [selectedIdx, setSelectedIdx] = useState(0);

  const pct =
    questions.length > 0
      ? parseFloat(((score / questions.length) * 100).toFixed(2))
      : 0;
  const passed = pct >= 70;

  const categorized = useMemo(() => {
    const incorrect: Question[] = [];
    const correct: Question[] = [];
    const skipped: Question[] = [];
    const flagged: Question[] = [];

    for (const q of questions) {
      const userAns = answers[q.id] || [];
      const wasSkipped = userAns.length === 0 || (mode === "practice" && !revealed.has(q.id));
      const right = isQuestionCorrect(q, answers, mode, revealed);

      if (bookmarked.has(q.id)) flagged.push(q);
      if (right) {
        correct.push(q);
      } else {
        incorrect.push(q);
        if (wasSkipped) skipped.push(q);
      }
    }

    return { incorrect, correct, skipped, flagged };
  }, [questions, answers, mode, revealed, bookmarked]);

  const filteredQuestions = useMemo(() => {
    if (filter === "incorrect") return categorized.incorrect;
    if (filter === "correct") return categorized.correct;
    if (filter === "skipped") return categorized.skipped;
    if (filter === "flagged") return categorized.flagged;
    return questions;
  }, [filter, questions, categorized]);

  const safeIdx = Math.min(selectedIdx, Math.max(0, filteredQuestions.length - 1));
  const activeQuestion = filteredQuestions[safeIdx];

  const renderQuestionCard = (question: Question, displayIndex: number) => {
    const origIdx = questions.indexOf(question);
    const userAns = answers[question.id] || [];
    const wasSkipped = userAns.length === 0 || (mode === "practice" && !revealed.has(question.id));
    const right = isQuestionCorrect(question, answers, mode, revealed);

    return (
      <div
        key={`${question.id}-${displayIndex}`}
        className={`surface-card rounded-2xl p-5 sm:p-6 border-2 ${
          right
            ? "border-emerald-500/30"
            : wasSkipped
            ? "border-amber-500/40"
            : "border-red-500/30"
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                right
                  ? "bg-emerald-500/12 text-emerald-500"
                  : wasSkipped
                  ? "bg-amber-500/12 text-amber-500"
                  : "bg-red-500/12 text-red-500"
              }`}
            >
              {right ? (
                <>
                  <CheckCircleIcon className="w-3.5 h-3.5" /> Correct
                </>
              ) : wasSkipped ? (
                <>Unanswered</>
              ) : (
                <>
                  <XCircleIcon className="w-3.5 h-3.5" /> Incorrect
                </>
              )}
            </span>
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${
                DOMAIN_BADGE_COLORS[question.domain] ||
                "bg-slate-500/10 text-slate-400 border-slate-500/20"
              }`}
            >
              {question.domain}
            </span>
            {bookmarked.has(question.id) && (
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/12 text-amber-500 border border-amber-500/25 font-medium">
                <FlagIcon className="w-3 h-3" filled /> Flagged
              </span>
            )}
          </div>
          <span className="text-xs font-mono text-[color:var(--muted)]">
            Question {origIdx + 1} of {questions.length}
          </span>
        </div>

        <p className="font-semibold text-base sm:text-lg leading-relaxed mb-4">
          <span className="text-[#ff9900] font-mono mr-2">Q{origIdx + 1}.</span>
          {question.text}
        </p>

        <div className="space-y-2.5">
          {question.options.map((opt) => {
            const selected = userAns.includes(opt.label);
            const isCorrect = question.correctAnswers.includes(opt.label);
            const isWrongPick = selected && !isCorrect;

            let cls = "rounded-xl p-3.5 sm:p-4 border-2 flex items-start gap-3 transition-colors ";
            if (isCorrect) cls += "border-emerald-500 bg-emerald-500/10 ";
            else if (isWrongPick) cls += "border-red-500 bg-red-500/10 ";
            else cls += "border-[color:var(--card-border)] opacity-60 ";

            return (
              <div key={opt.label} className={cls}>
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold font-mono shrink-0 ${
                    isCorrect
                      ? "bg-emerald-500 text-white"
                      : isWrongPick
                      ? "bg-red-500 text-white"
                      : "bg-[color:var(--card-elevated)] border border-[color:var(--card-border)]"
                  }`}
                >
                  {opt.label}
                </span>
                <div className="flex-1 pt-1 text-sm sm:text-base">
                  <span>{opt.text}</span>
                  {isCorrect && selected && (
                    <span className="ml-2 inline-block text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-semibold">
                      Your answer
                    </span>
                  )}
                  {isCorrect && !selected && (
                    <span className="ml-2 inline-block text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-semibold">
                      Correct answer
                    </span>
                  )}
                  {isWrongPick && (
                    <span className="ml-2 inline-block text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-500 font-semibold">
                      Your answer
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <ExplanationBox explanation={question.explanation} />
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Score Banner */}
      <section
        className={`rounded-2xl p-6 sm:p-8 border ${
          passed
            ? "bg-emerald-500/8 border-emerald-500/30"
            : "bg-red-500/8 border-red-500/30"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider mb-2">
              <span className={passed ? "text-emerald-500" : "text-red-500"}>
                {passed ? "Passed" : "Needs More Practice"}
              </span>
              <span className="text-[color:var(--muted)]">·</span>
              <span className="text-[color:var(--muted)]">{examTitle}</span>
            </div>
            <div className="flex items-baseline gap-4">
              <span
                className={`text-4xl sm:text-5xl font-black font-mono ${
                  passed ? "text-emerald-500" : "text-red-500"
                }`}
              >
                {pct}%
              </span>
              <span className="text-xl font-bold font-mono text-[color:var(--muted)]">
                {score}/{questions.length} correct
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-[color:var(--muted)]">
              <span className="inline-flex items-center gap-1">
                <AwardIcon className="w-3.5 h-3.5" />
                Passing threshold: 70%
              </span>
              {durationSeconds ? (
                <span className="inline-flex items-center gap-1">
                  <ClockIcon className="w-3.5 h-3.5" />
                  Completed in {formatDuration(durationSeconds)}
                </span>
              ) : null}
              <span>{categorized.incorrect.length} to review</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {categorized.incorrect.length > 0 && (
              <button
                onClick={() => onRetryIncorrect(categorized.incorrect)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-semibold text-sm transition-colors shadow-md shadow-[#ff9900]/20"
              >
                <RotateCcwIcon className="w-4 h-4" />
                Retry Incorrect ({categorized.incorrect.length})
              </button>
            )}
            <button
              onClick={onRetakeFull}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] hover:border-[#ff9900] font-medium text-sm transition-colors"
            >
              <RotateCcwIcon className="w-4 h-4" />
              Retake Full
            </button>
            <Link
              href="/results"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] hover:border-[#ff9900] font-medium text-sm transition-colors"
            >
              <BarChartIcon className="w-4 h-4 text-[#ff9900]" />
              Analytics
            </Link>
            <Link
              href={kind === "topic" ? "/topic" : "/"}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] hover:border-[#ff9900] font-medium text-sm transition-colors"
            >
              All {kind === "topic" ? "Topics" : "Exams"}
            </Link>
          </div>
        </div>
      </section>

      {/* Domain Breakdown */}
      {domainScores.length > 0 && (
        <section className="surface-card rounded-2xl p-5 sm:p-6">
          <h2 className="text-lg font-bold mb-4">Performance by AWS Domain</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {domainScores.map((ds) => (
              <div
                key={ds.domain}
                className="rounded-xl p-4 bg-[color:var(--card-elevated)] border border-[color:var(--card-border)]"
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${
                      DOMAIN_BADGE_COLORS[ds.domain] ||
                      "bg-slate-500/10 text-slate-400 border-slate-500/20"
                    }`}
                  >
                    {ds.domain}
                  </span>
                  <span className="text-sm font-bold font-mono">
                    {ds.correct}/{ds.total} ({ds.percentage}%)
                  </span>
                </div>
                <div className="w-full bg-[color:var(--card-border)] rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all duration-700 ${
                      DOMAIN_BAR_COLORS[ds.domain] || "bg-slate-500"
                    }`}
                    style={{ width: `${ds.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Review Controls */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", label: "All", count: questions.length },
                { key: "incorrect", label: "Incorrect", count: categorized.incorrect.length },
                { key: "correct", label: "Correct", count: categorized.correct.length },
                { key: "skipped", label: "Unanswered", count: categorized.skipped.length },
                { key: "flagged", label: "Flagged", count: categorized.flagged.length },
              ] as { key: ReviewFilter; label: string; count: number }[]
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setFilter(tab.key);
                  setSelectedIdx(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  filter === tab.key
                    ? "bg-[#ff9900] text-[#1a2332] border-[#ff9900]"
                    : "bg-[color:var(--card)] text-[color:var(--muted)] border-[color:var(--card-border)] hover:border-[#ff9900]/50"
                }`}
              >
                {tab.label} <span className="font-mono opacity-80">({tab.count})</span>
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl p-1 bg-[color:var(--card)] border border-[color:var(--card-border)] self-start">
            <button
              onClick={() => setViewLayout("single")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewLayout === "single"
                  ? "bg-[#ff9900] text-[#1a2332]"
                  : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
              }`}
            >
              One by One
            </button>
            <button
              onClick={() => setViewLayout("list")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewLayout === "list"
                  ? "bg-[#ff9900] text-[#1a2332]"
                  : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
              }`}
            >
              Scroll All
            </button>
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center text-[color:var(--muted)]">
            No questions in this filter.
          </div>
        ) : viewLayout === "list" ? (
          <div className="space-y-4">
            {filteredQuestions.map((question, idx) => renderQuestionCard(question, idx))}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Numbered pills */}
            <div className="surface-card rounded-2xl p-4">
              <div className="flex gap-1.5 flex-wrap">
                {filteredQuestions.map((question, idx) => {
                  const origIdx = questions.indexOf(question);
                  const userAns = answers[question.id] || [];
                  const wasSkipped =
                    userAns.length === 0 || (mode === "practice" && !revealed.has(question.id));
                  const right = isQuestionCorrect(question, answers, mode, revealed);

                  return (
                    <button
                      key={question.id}
                      onClick={() => setSelectedIdx(idx)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold font-mono transition-all ${
                        idx === safeIdx
                          ? "ring-2 ring-offset-2 ring-[#ff9900] dark:ring-offset-[#0b1120] scale-105"
                          : ""
                      } ${
                        right
                          ? "bg-emerald-500 text-white"
                          : wasSkipped
                          ? "bg-amber-500 text-white"
                          : "bg-red-500 text-white"
                      }`}
                    >
                      {origIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeQuestion && renderQuestionCard(activeQuestion, safeIdx)}

            <div className="flex items-center justify-between">
              <button
                onClick={() => setSelectedIdx((p) => Math.max(0, p - 1))}
                disabled={safeIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] disabled:opacity-35 hover:border-[#ff9900] text-sm font-medium transition-colors"
              >
                <ChevronLeftIcon className="w-4 h-4" />
                Previous
              </button>
              <span className="text-xs font-mono text-[color:var(--muted)]">
                {safeIdx + 1} / {filteredQuestions.length}
              </span>
              <button
                onClick={() =>
                  setSelectedIdx((p) => Math.min(filteredQuestions.length - 1, p + 1))
                }
                disabled={safeIdx === filteredQuestions.length - 1}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] disabled:opacity-35 hover:border-[#ff9900] text-sm font-medium transition-colors"
              >
                Next
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
