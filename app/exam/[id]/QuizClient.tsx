"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { Exam, ExamResult, DomainScore, Question, QuizKind, QuizMode, SavedQuizSession } from "@/lib/types";
import {
  clearQuizSession,
  getSavedSession,
  getSessionKey,
  saveQuizSession,
} from "@/lib/storage";
import QuizReview, { DOMAIN_BADGE_COLORS } from "./QuizReview";
import ExplanationBox from "@/app/components/ExplanationBox";
import {
  AwardIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
  FlagIcon,
  GridIcon,
  KeyboardIcon,
  PauseIcon,
  PlayIcon,
  ShuffleIcon,
  SkipForwardIcon,
  TargetIcon,
  XIcon,
} from "@/app/components/Icons";

const DEFAULT_EXAM_SECONDS = 60 * 60;

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQuestionSet(sourceQuestions: Question[], shouldShuffle: boolean): Question[] {
  const base = shouldShuffle ? shuffle(sourceQuestions) : [...sourceQuestions];
  const LABELS = ["A", "B", "C", "D", "E"];
  return base.map((q) => {
    if (!shouldShuffle) return q;
    const shuffledOpts = shuffle(q.options);
    const labelMap: Record<string, string> = {};
    shuffledOpts.forEach((opt, i) => {
      labelMap[opt.label] = LABELS[i];
    });
    return {
      ...q,
      options: shuffledOpts.map((opt, i) => ({ ...opt, label: LABELS[i] })),
      correctAnswers: q.correctAnswers.map((a) => labelMap[a]),
    };
  });
}

type NavFilter = "all" | "todo" | "flagged" | "wrong";

export default function QuizClient({ exam }: { exam: Exam }) {
  const kind: QuizKind =
    exam.kind || (exam.title.toLowerCase().includes("topic") ? "topic" : "exam");

  const [questions, setQuestions] = useState<Question[]>(exam.questions);
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_EXAM_SECONDS);
  const [totalSeconds, setTotalSeconds] = useState(DEFAULT_EXAM_SECONDS);
  const [started, setStarted] = useState(false);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<QuizMode>("exam");
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [bookmarked, setBookmarked] = useState<Set<number>>(new Set());
  const [eliminated, setEliminated] = useState<Record<number, string[]>>({});

  // Convenience UI toggles
  const [shuffleEnabled, setShuffleEnabled] = useState(true);
  const [autoCheckSingle, setAutoCheckSingle] = useState(true);
  const [hideTimer, setHideTimer] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navFilter, setNavFilter] = useState<NavFilter>("all");
  const [savedSession, setSavedSession] = useState<SavedQuizSession | null>(null);
  const [isRetrySubset, setIsRetrySubset] = useState(false);
  const [elapsedDuration, setElapsedDuration] = useState<number | undefined>(undefined);
  const practiceStartRef = useRef<number | null>(null);

  // Check for saved session on mount
  useEffect(() => {
    setSavedSession(getSavedSession(kind, exam.id));
  }, [kind, exam.id]);

  const isPractice = mode === "practice";
  const q = questions[currentQ] || questions[0];

  const answeredCount = useMemo(
    () =>
      questions.filter((item) => (answers[item.id] || []).length > 0).length,
    [questions, answers]
  );

  const unansweredQuestions = useMemo(
    () => questions.filter((item) => (answers[item.id] || []).length === 0),
    [questions, answers]
  );

  const flaggedQuestions = useMemo(
    () => questions.filter((item) => bookmarked.has(item.id)),
    [questions, bookmarked]
  );

  const practiceStats = useMemo(() => {
    if (!isPractice) return { correct: 0, wrong: 0, pct: 0 };
    let correct = 0;
    let wrong = 0;
    for (const item of questions) {
      if (!revealed.has(item.id)) continue;
      const userAns = [...(answers[item.id] || [])].sort().join(",");
      if (userAns === [...item.correctAnswers].sort().join(",")) correct++;
      else wrong++;
    }
    const pct =
      questions.length > 0
        ? parseFloat(((correct / questions.length) * 100).toFixed(2))
        : 0;
    return { correct, wrong, pct };
  }, [isPractice, questions, revealed, answers]);

  const computeDomainScores = useCallback((): DomainScore[] => {
    const map: Record<string, { correct: number; total: number }> = {};
    for (const item of questions) {
      if (!map[item.domain]) map[item.domain] = { correct: 0, total: 0 };
      map[item.domain].total++;
      const userAns = [...(answers[item.id] || [])].sort().join(",");
      const right =
        (isPractice ? revealed.has(item.id) : true) &&
        userAns === [...item.correctAnswers].sort().join(",");
      if (right) map[item.domain].correct++;
    }
    return Object.entries(map).map(([domain, { correct, total }]) => ({
      domain,
      correct,
      total,
      percentage: parseFloat(((correct / total) * 100).toFixed(2)),
    }));
  }, [questions, answers, isPractice, revealed]);

  const submit = useCallback(() => {
    if (submitted) return;
    const finalScore = questions.filter((item) => {
      if (isPractice && !revealed.has(item.id)) return false;
      const userAns = [...(answers[item.id] || [])].sort().join(",");
      return userAns === [...item.correctAnswers].sort().join(",");
    }).length;

    const domainScores = computeDomainScores();
    const spentSeconds = isPractice
      ? practiceStartRef.current
        ? Math.round((Date.now() - practiceStartRef.current) / 1000)
        : undefined
      : Math.max(1, totalSeconds - timeLeft);

    setElapsedDuration(spentSeconds);

    // Only persist full attempts to overall analytics (not subset error retries)
    if (!isRetrySubset) {
      const result: ExamResult = {
        examId: exam.id,
        examTitle: exam.title,
        kind,
        mode,
        score: finalScore,
        total: questions.length,
        percentage: parseFloat(((finalScore / questions.length) * 100).toFixed(2)),
        date: new Date().toISOString(),
        durationSeconds: spentSeconds,
        answers,
        domainScores,
      };
      // Dynamically import or call storage helper
      import("@/lib/storage").then(({ saveExamResult }) => {
        saveExamResult(result);
      });
      clearQuizSession(kind, exam.id);
      setSavedSession(null);
    }

    setShowReviewModal(false);
    setSubmitted(true);
  }, [
    submitted,
    questions,
    isPractice,
    revealed,
    answers,
    computeDomainScores,
    totalSeconds,
    timeLeft,
    isRetrySubset,
    exam.id,
    exam.title,
    kind,
    mode,
  ]);

  // Auto-save active session (only for full exam/topic runs, not subset retry)
  useEffect(() => {
    if (!started || submitted || isRetrySubset) return;
    const session: SavedQuizSession = {
      key: getSessionKey(kind, exam.id),
      kind,
      examId: exam.id,
      examTitle: exam.title,
      mode,
      shuffledQuestions: questions,
      answers,
      skipped: Array.from(skipped),
      revealed: Array.from(revealed),
      bookmarked: Array.from(bookmarked),
      eliminated,
      currentQ,
      timeLeft,
      totalSeconds,
      updatedAt: new Date().toISOString(),
    };
    saveQuizSession(session);
  }, [
    started,
    submitted,
    isRetrySubset,
    kind,
    exam.id,
    exam.title,
    mode,
    questions,
    answers,
    skipped,
    revealed,
    bookmarked,
    eliminated,
    currentQ,
    timeLeft,
    totalSeconds,
  ]);

  // Countdown timer in Exam Mode
  useEffect(() => {
    if (!started || submitted || paused || isPractice) return;
    if (timeLeft <= 0) {
      submit();
      return;
    }
    const t = setTimeout(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, started, submitted, paused, submit, isPractice]);

  const startNewSession = (chosenMode: QuizMode, sourceQs = exam.questions, subset = false) => {
    const built = buildQuestionSet(sourceQs, shuffleEnabled);
    setQuestions(built);
    setMode(chosenMode);
    setAnswers({});
    setSkipped(new Set());
    setRevealed(new Set());
    setBookmarked(new Set());
    setEliminated({});
    setCurrentQ(0);
    setPaused(false);
    setSubmitted(false);
    setShowReviewModal(false);
    setNavFilter("all");
    setIsRetrySubset(subset);
    setElapsedDuration(undefined);
    setTimeLeft(DEFAULT_EXAM_SECONDS);
    setTotalSeconds(DEFAULT_EXAM_SECONDS);
    practiceStartRef.current = Date.now();
    if (!subset) {
      clearQuizSession(kind, exam.id);
      setSavedSession(null);
    }
    setStarted(true);
  };

  const resumeSavedSession = () => {
    if (!savedSession) return;
    setQuestions(savedSession.shuffledQuestions);
    setMode(savedSession.mode);
    setAnswers(savedSession.answers || {});
    setSkipped(new Set(savedSession.skipped || []));
    setRevealed(new Set(savedSession.revealed || []));
    setBookmarked(new Set(savedSession.bookmarked || []));
    setEliminated(savedSession.eliminated || {});
    setCurrentQ(
      Math.min(savedSession.currentQ || 0, savedSession.shuffledQuestions.length - 1)
    );
    setTimeLeft(savedSession.timeLeft ?? DEFAULT_EXAM_SECONDS);
    setTotalSeconds(savedSession.totalSeconds ?? DEFAULT_EXAM_SECONDS);
    setPaused(false);
    setSubmitted(false);
    setIsRetrySubset(false);
    practiceStartRef.current = Date.now();
    setStarted(true);
  };

  const toggleAnswer = useCallback(
    (qId: number, label: string, isMultiple: boolean) => {
      if (submitted || paused) return;
      if (isPractice && revealed.has(qId)) return;

      // Clear elimination if selecting that option
      setEliminated((prev) => {
        const current = prev[qId] || [];
        if (!current.includes(label)) return prev;
        return { ...prev, [qId]: current.filter((l) => l !== label) };
      });

      setSkipped((prev) => {
        if (!prev.has(qId)) return prev;
        const next = new Set(prev);
        next.delete(qId);
        return next;
      });

      setAnswers((prev) => {
        const current = prev[qId] || [];
        if (isMultiple) {
          const nextArr = current.includes(label)
            ? current.filter((a) => a !== label)
            : [...current, label];
          return { ...prev, [qId]: nextArr };
        }
        return { ...prev, [qId]: [label] };
      });

      if (isPractice && !isMultiple && autoCheckSingle) {
        setRevealed((prev) => new Set(prev).add(qId));
      }
    },
    [submitted, paused, isPractice, revealed, autoCheckSingle]
  );

  const toggleEliminate = (e: React.MouseEvent, qId: number, label: string) => {
    e.stopPropagation();
    if (submitted || paused) return;
    if (isPractice && revealed.has(qId)) return;
    setEliminated((prev) => {
      const curr = prev[qId] || [];
      return {
        ...prev,
        [qId]: curr.includes(label) ? curr.filter((x) => x !== label) : [...curr, label],
      };
    });
  };

  const checkAnswer = useCallback(() => {
    if (!q || (answers[q.id] || []).length === 0) return;
    setRevealed((prev) => new Set(prev).add(q.id));
  }, [q, answers]);

  const skipQuestion = useCallback(() => {
    if (!q) return;
    setSkipped((prev) => new Set(prev).add(q.id));
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });
    if (currentQ < questions.length - 1) setCurrentQ((p) => p + 1);
  }, [q, currentQ, questions.length]);

  const toggleBookmark = useCallback((qId: number) => {
    setBookmarked((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!started || submitted || paused || showReviewModal) return;

    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentQ((p) => Math.max(0, p - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentQ((p) => Math.min(questions.length - 1, p + 1));
      } else if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        setShowShortcuts((s) => !s);
      } else if (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "b") {
        e.preventDefault();
        if (q) toggleBookmark(q.id);
      } else if (e.key.toLowerCase() === "s" && !isPractice) {
        e.preventDefault();
        skipQuestion();
      } else if (e.key === "Enter" && isPractice && q) {
        if (!revealed.has(q.id) && (answers[q.id] || []).length > 0) {
          e.preventDefault();
          checkAnswer();
        } else if (revealed.has(q.id) && currentQ < questions.length - 1) {
          e.preventDefault();
          setCurrentQ((p) => p + 1);
        }
      } else if (/^[1-5]$/.test(e.key) && q) {
        const idx = parseInt(e.key, 10) - 1;
        if (q.options[idx]) {
          e.preventDefault();
          toggleAnswer(q.id, q.options[idx].label, q.isMultiple);
        }
      } else if (/^[a-eA-E]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && q) {
        const label = e.key.toUpperCase();
        if (q.options.some((o) => o.label === label)) {
          e.preventDefault();
          toggleAnswer(q.id, label, q.isMultiple);
        }
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    started,
    submitted,
    paused,
    showReviewModal,
    questions.length,
    q,
    isPractice,
    revealed,
    answers,
    currentQ,
    toggleBookmark,
    skipQuestion,
    checkAnswer,
    toggleAnswer,
  ]);

  // Filtered navigator indices
  const navIndices = useMemo(() => {
    return questions
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (navFilter === "todo") {
          return (answers[item.id] || []).length === 0 || skipped.has(item.id);
        }
        if (navFilter === "flagged") {
          return bookmarked.has(item.id);
        }
        if (navFilter === "wrong" && isPractice) {
          if (!revealed.has(item.id)) return false;
          const userAns = [...(answers[item.id] || [])].sort().join(",");
          return userAns !== [...item.correctAnswers].sort().join(",");
        }
        return true;
      });
  }, [questions, navFilter, answers, skipped, bookmarked, isPractice, revealed]);

  // Start Screen
  if (!started) {
    const cleanTitle =
      kind === "topic" ? exam.title.replace(/^Topic \d+:\s*/, "") : exam.title;

    return (
      <div className="max-w-3xl mx-auto py-4 sm:py-8 animate-fade-in space-y-6">
        <Link
          href={kind === "topic" ? "/topic" : "/"}
          className="inline-flex items-center gap-1.5 text-sm text-[color:var(--muted)] hover:text-[#ff9900] transition-colors"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          Back to {kind === "topic" ? "Topics" : "Exams"}
        </Link>

        <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#ff9900]/12 text-[#ff9900] border border-[#ff9900]/25 mb-3">
              {kind === "topic" ? `Topic ${exam.id}` : `Practice Exam ${exam.id}`}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold">{cleanTitle}</h1>
            <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-[color:var(--muted)]">
              <span className="font-mono">{exam.questions.length} questions</span>
              <span>·</span>
              <span>70% passing score</span>
              <span>·</span>
              <span>Auto-saved in browser</span>
            </div>
          </div>

          {/* Resume saved session banner */}
          {savedSession && (
            <div className="rounded-xl p-4 sm:p-5 bg-blue-500/10 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-blue-500">
                  Saved session available ({savedSession.mode === "practice" ? "Practice" : "Exam"} Mode)
                </p>
                <p className="text-xs text-[color:var(--muted)] mt-1">
                  {Object.values(savedSession.answers).filter((a) => a.length > 0).length} of{" "}
                  {savedSession.shuffledQuestions.length} answered · Question{" "}
                  {savedSession.currentQ + 1}
                  {savedSession.mode === "exam"
                    ? ` · ${formatTime(savedSession.timeLeft)} left`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={resumeSavedSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
                >
                  <PlayIcon className="w-3.5 h-3.5" />
                  Resume Session
                </button>
                <button
                  onClick={() => {
                    clearQuizSession(kind, exam.id);
                    setSavedSession(null);
                  }}
                  className="px-3 py-2 rounded-xl border border-[color:var(--card-border)] text-xs font-medium text-[color:var(--muted)] hover:text-red-500 transition-colors"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {/* Shuffle preference */}
          <div className="flex items-center justify-between rounded-xl p-4 bg-[color:var(--card-elevated)] border border-[color:var(--card-border)]">
            <div className="flex items-center gap-3">
              <ShuffleIcon className="w-5 h-5 text-[#ff9900]" />
              <div>
                <p className="text-sm font-semibold">Shuffle questions &amp; answer choices</p>
                <p className="text-xs text-[color:var(--muted)]">
                  Randomizes order so you learn concepts instead of positions
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={shuffleEnabled}
              onClick={() => setShuffleEnabled((v) => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors ${
                shuffleEnabled ? "bg-[#ff9900]" : "bg-slate-400/40"
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  shuffleEnabled ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* Mode Selection */}
          <div className="grid sm:grid-cols-2 gap-4">
            <button
              onClick={() => startNewSession("exam")}
              className="text-left rounded-2xl p-5 bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] transition-all shadow-lg shadow-[#ff9900]/20 group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="w-10 h-10 rounded-xl bg-[#1a2332]/15 flex items-center justify-center">
                  <ClockIcon className="w-5 h-5" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#1a2332]/15">
                  Timed
                </span>
              </div>
              <h2 className="text-xl font-bold">Exam Mode</h2>
              <p className="text-xs mt-1.5 text-[#1a2332]/80 leading-relaxed">
                60-minute countdown timer, pause anytime, flag questions, and review before submitting.
              </p>
            </button>

            <button
              onClick={() => startNewSession("practice")}
              className="text-left rounded-2xl p-5 border-2 border-[#ff9900]/60 hover:border-[#ff9900] hover:bg-[#ff9900]/5 transition-all group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="w-10 h-10 rounded-xl bg-[#ff9900]/15 text-[#ff9900] flex items-center justify-center">
                  <TargetIcon className="w-5 h-5" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#ff9900]/15 text-[#ff9900]">
                  Untimed
                </span>
              </div>
              <h2 className="text-xl font-bold">Practice Mode</h2>
              <p className="text-xs mt-1.5 text-[color:var(--muted)] leading-relaxed">
                No timer, instant answer feedback as you go, live accuracy tracker, and flagging.
              </p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Results & Review Screen
  if (submitted) {
    const finalScore = questions.filter((item) => {
      if (isPractice && !revealed.has(item.id)) return false;
      const userAns = [...(answers[item.id] || [])].sort().join(",");
      return userAns === [...item.correctAnswers].sort().join(",");
    }).length;

    return (
      <QuizReview
        examTitle={isRetrySubset ? `${exam.title} (Retry Incorrect)` : exam.title}
        kind={kind}
        mode={mode}
        questions={questions}
        answers={answers}
        revealed={revealed}
        bookmarked={bookmarked}
        domainScores={computeDomainScores()}
        score={finalScore}
        durationSeconds={elapsedDuration}
        onRetakeFull={() => startNewSession(mode, exam.questions, false)}
        onRetryIncorrect={(incorrectQs) => startNewSession("practice", incorrectQs, true)}
      />
    );
  }

  if (!q) return null;

  const isRevealed = isPractice && revealed.has(q.id);
  const qUserAns = [...(answers[q.id] || [])].sort().join(",");
  const qIsCorrect = isRevealed && qUserAns === [...q.correctAnswers].sort().join(",");
  const qEliminated = eliminated[q.id] || [];
  const timerUrgent = !isPractice && timeLeft < 300 && timeLeft > 0;
  const timerCritical = !isPractice && timeLeft < 60;

  const renderNavigatorPanel = () => (
    <div className="surface-card rounded-2xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold">Question Navigator</h3>
        <span className="text-xs font-mono text-[color:var(--muted)]">
          {answeredCount}/{questions.length}
        </span>
      </div>

      {/* Quick status summary */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-[color:var(--card-elevated)] p-2">
          <p className="text-sm font-bold font-mono text-[#ff9900]">{answeredCount}</p>
          <p className="text-[10px] text-[color:var(--muted)]">Answered</p>
        </div>
        <div className="rounded-lg bg-[color:var(--card-elevated)] p-2">
          <p className="text-sm font-bold font-mono">{unansweredQuestions.length}</p>
          <p className="text-[10px] text-[color:var(--muted)]">Remaining</p>
        </div>
        <div className="rounded-lg bg-[color:var(--card-elevated)] p-2">
          <p className="text-sm font-bold font-mono text-amber-500">{bookmarked.size}</p>
          <p className="text-[10px] text-[color:var(--muted)]">Flagged</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { key: "all", label: "All" },
            { key: "todo", label: "Todo" },
            { key: "flagged", label: "Flagged" },
            ...(isPractice ? [{ key: "wrong", label: "Wrong" }] : []),
          ] as { key: NavFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setNavFilter(tab.key)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              navFilter === tab.key
                ? "bg-[#ff9900] text-[#1a2332]"
                : "bg-[color:var(--card-elevated)] text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Number grid */}
      <div className="grid grid-cols-5 gap-1.5 max-h-[300px] overflow-y-auto pr-1">
        {navIndices.length === 0 ? (
          <p className="col-span-5 text-xs text-center text-[color:var(--muted)] py-4">
            No questions match filter
          </p>
        ) : (
          navIndices.map(({ item, idx }) => {
            const answered = (answers[item.id] || []).length > 0;
            const isSkipped = skipped.has(item.id);
            const itemRevealed = revealed.has(item.id);
            const isFlagged = bookmarked.has(item.id);
            const revCorrect =
              itemRevealed &&
              [...(answers[item.id] || [])].sort().join(",") ===
                [...item.correctAnswers].sort().join(",");

            let cellCls =
              "relative h-8 rounded-lg text-xs font-bold font-mono transition-all flex items-center justify-center ";
            if (idx === currentQ) {
              cellCls += "bg-[#ff9900] text-[#1a2332] dot-active ";
            } else if (itemRevealed) {
              cellCls += revCorrect
                ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/40 "
                : "bg-red-500/20 text-red-500 border border-red-500/40 ";
            } else if (isSkipped) {
              cellCls += "bg-amber-500/15 text-amber-500 border border-amber-500/40 ";
            } else if (answered) {
              cellCls += "bg-[#ff9900]/20 text-[#ff9900] border border-[#ff9900]/30 ";
            } else {
              cellCls +=
                "bg-[color:var(--card-elevated)] text-[color:var(--muted)] border border-[color:var(--card-border)] hover:border-[#ff9900]/50 ";
            }

            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentQ(idx);
                  setMobileNavOpen(false);
                }}
                className={cellCls}
                title={`Question ${idx + 1}`}
              >
                {idx + 1}
                {isFlagged && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-[color:var(--card)]" />
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Submit button in sidebar */}
      <button
        onClick={() => {
          if (isPractice) submit();
          else setShowReviewModal(true);
        }}
        className="w-full py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-bold text-sm transition-colors shadow-md shadow-[#ff9900]/15"
      >
        {isPractice ? "Finish Practice" : "Review & Submit"}
      </button>
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Control Bar */}
      <div className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-bold text-base sm:text-lg truncate">
            {isRetrySubset ? `${exam.title} · Retry` : exam.title}
          </h1>
          <span
            className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold border shrink-0 ${
              isPractice
                ? "bg-blue-500/12 text-blue-500 border-blue-500/25"
                : "bg-[#ff9900]/12 text-[#ff9900] border-[#ff9900]/25"
            }`}
          >
            {isPractice ? "Practice" : "Exam"}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isPractice ? (
            <>
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] text-xs font-mono font-bold">
                <span className="text-emerald-500">✓ {practiceStats.correct}</span>
                <span className="text-red-500">✗ {practiceStats.wrong}</span>
                <span className="text-[#ff9900]">{practiceStats.pct}%</span>
              </div>
              <button
                onClick={() => setAutoCheckSingle((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  autoCheckSingle
                    ? "bg-blue-500/12 text-blue-500 border-blue-500/30"
                    : "border-[color:var(--card-border)] text-[color:var(--muted)]"
                }`}
                title="Automatically reveal single-choice answers on click"
              >
                Auto-check: {autoCheckSingle ? "On" : "Off"}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setHideTimer((v) => !v)}
                className="p-2 rounded-xl border border-[color:var(--card-border)] text-[color:var(--muted)] hover:border-[#ff9900] hover:text-[color:var(--foreground)] transition-colors"
                title={hideTimer ? "Show timer" : "Hide timer"}
                aria-label={hideTimer ? "Show timer" : "Hide timer"}
              >
                {hideTimer ? <EyeIcon className="w-4 h-4" /> : <EyeOffIcon className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setPaused((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  paused
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500"
                    : "border-[color:var(--card-border)] text-[color:var(--muted)] hover:border-[#ff9900]"
                }`}
              >
                {paused ? <PlayIcon className="w-3.5 h-3.5" /> : <PauseIcon className="w-3.5 h-3.5" />}
                <span>{paused ? "Resume" : "Pause"}</span>
              </button>

              {!hideTimer && (
                <div
                  className={`font-mono text-sm sm:text-base font-bold px-3.5 py-1.5 rounded-xl border ${
                    paused
                      ? "bg-blue-500/15 border-blue-500/30 text-blue-500"
                      : timerCritical
                      ? "bg-red-500 border-red-500 text-white timer-urgent"
                      : timerUrgent
                      ? "bg-[#ff9900]/15 border-[#ff9900]/40 text-[#ff9900]"
                      : "bg-[color:var(--card-elevated)] border-[color:var(--card-border)]"
                  }`}
                >
                  {formatTime(timeLeft)}
                </div>
              )}
            </>
          )}

          <button
            onClick={() => setShowShortcuts((s) => !s)}
            className={`p-2 rounded-xl border transition-colors ${
              showShortcuts
                ? "border-[#ff9900] text-[#ff9900] bg-[#ff9900]/10"
                : "border-[color:var(--card-border)] text-[color:var(--muted)] hover:border-[#ff9900]"
            }`}
            title="Keyboard shortcuts (?)"
            aria-label="Toggle keyboard shortcuts"
          >
            <KeyboardIcon className="w-4 h-4" />
          </button>

          <button
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[color:var(--card-border)] text-xs font-semibold hover:border-[#ff9900]"
          >
            <GridIcon className="w-3.5 h-3.5" />
            <span>
              {currentQ + 1}/{questions.length}
            </span>
          </button>
        </div>
      </div>

      {/* Keyboard shortcuts banner */}
      {showShortcuts && (
        <div className="surface-card rounded-xl px-4 py-3 text-xs text-[color:var(--muted)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                1-5
              </kbd>{" "}
              or{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                A-E
              </kbd>{" "}
              Select option
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                ←
              </kbd>{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                →
              </kbd>{" "}
              Prev / Next
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                F
              </kbd>{" "}
              Flag
            </span>
            {!isPractice && (
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                  S
                </kbd>{" "}
                Skip
              </span>
            )}
            {isPractice && (
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono">
                  Enter
                </kbd>{" "}
                Check / Next
              </span>
            )}
          </div>
          <button onClick={() => setShowShortcuts(false)} className="text-[#ff9900] font-semibold">
            Hide
          </button>
        </div>
      )}

      {/* Progress Bar */}
      <div className="w-full bg-[color:var(--card-border)] rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-[#ff9900] h-1.5 rounded-full transition-all duration-300"
          style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Main Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question & Controls */}
        <div className="lg:col-span-8 space-y-5">
          <div
            className={`surface-card rounded-2xl p-5 sm:p-7 animate-slide-in ${
              isRevealed
                ? qIsCorrect
                  ? "ring-2 ring-emerald-500/40"
                  : "ring-2 ring-red-500/40"
                : skipped.has(q.id)
                ? "ring-2 ring-amber-400/40"
                : ""
            }`}
            key={currentQ}
          >
            {/* Question Metadata Header */}
            <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-[#ff9900] text-[#1a2332] text-xs font-bold font-mono">
                  Q{currentQ + 1} / {questions.length}
                </span>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${
                    DOMAIN_BADGE_COLORS[q.domain] ||
                    "bg-slate-500/10 text-slate-400 border-slate-500/20"
                  }`}
                >
                  {q.domain}
                </span>
                {q.isMultiple && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#ff9900]/12 text-[#ff9900] border border-[#ff9900]/25 font-semibold">
                    Select {q.correctAnswers.length} answers
                  </span>
                )}
                {skipped.has(q.id) && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 font-semibold">
                    Skipped
                  </span>
                )}
                {isRevealed && (
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${
                      qIsCorrect
                        ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                        : "bg-red-500/15 text-red-500 border-red-500/30"
                    }`}
                  >
                    {qIsCorrect ? "Correct" : "Incorrect"}
                  </span>
                )}
              </div>

              <button
                onClick={() => toggleBookmark(q.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  bookmarked.has(q.id)
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                    : "border-[color:var(--card-border)] text-[color:var(--muted)] hover:border-amber-500/50 hover:text-amber-500"
                }`}
                title="Flag for review (F)"
              >
                <FlagIcon className="w-3.5 h-3.5" filled={bookmarked.has(q.id)} />
                <span>{bookmarked.has(q.id) ? "Flagged" : "Flag"}</span>
              </button>
            </div>

            {/* Question Text */}
            <h2 className="text-lg sm:text-xl font-semibold leading-relaxed mb-6">
              {q.text}
            </h2>

            {/* Options */}
            <div className="space-y-3">
              {q.options.map((opt) => {
                const selected = (answers[q.id] || []).includes(opt.label);
                const isCorrect = q.correctAnswers.includes(opt.label);
                const isWrongPick = selected && !isCorrect;
                const isCrossedOut = qEliminated.includes(opt.label);

                if (isRevealed) {
                  let cls =
                    "rounded-xl p-4 border-2 flex items-start gap-3 transition-all ";
                  if (isCorrect) cls += "border-emerald-500 bg-emerald-500/10 ";
                  else if (isWrongPick) cls += "border-red-500 bg-red-500/10 ";
                  else cls += "border-[color:var(--card-border)] opacity-55 ";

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
                      <div className="flex-1 pt-0.5 text-sm sm:text-base leading-relaxed">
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
                }

                return (
                  <div
                    key={opt.label}
                    onClick={() => toggleAnswer(q.id, opt.label, q.isMultiple)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        toggleAnswer(q.id, opt.label, q.isMultiple);
                      }
                    }}
                    className={`group rounded-xl p-4 border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      selected
                        ? "border-[#ff9900] bg-[#ff9900]/10 shadow-sm"
                        : isCrossedOut
                        ? "border-[color:var(--card-border)] opacity-45"
                        : "border-[color:var(--card-border)] hover:border-[#ff9900]/55 hover:bg-[color:var(--card-elevated)]/50"
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold font-mono shrink-0 transition-colors ${
                        selected
                          ? "bg-[#ff9900] text-[#1a2332]"
                          : "bg-[color:var(--card-elevated)] border border-[color:var(--card-border)]"
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span
                      className={`flex-1 pt-0.5 text-sm sm:text-base leading-relaxed ${
                        isCrossedOut ? "line-through" : ""
                      }`}
                    >
                      {opt.text}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => toggleEliminate(e, q.id, opt.label)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-opacity shrink-0 ${
                        isCrossedOut
                          ? "opacity-100 bg-slate-500/20 text-[color:var(--foreground)]"
                          : "opacity-0 group-hover:opacity-100 text-[color:var(--muted)] hover:bg-[color:var(--card-elevated)]"
                      }`}
                      title="Cross out option"
                    >
                      {isCrossedOut ? "Undo" : "Strike"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Practice Mode Check Answer */}
            {isPractice && !isRevealed && (
              <div className="mt-5">
                <button
                  onClick={checkAnswer}
                  disabled={(answers[q.id] || []).length === 0}
                  className="w-full py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  Check Answer
                </button>
              </div>
            )}

            {isPractice && isRevealed && (
              <ExplanationBox explanation={q.explanation} />
            )}
          </div>

          {/* Bottom Navigation Bar */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setCurrentQ((p) => Math.max(0, p - 1))}
              disabled={currentQ === 0}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] disabled:opacity-35 hover:border-[#ff9900] text-sm font-medium transition-colors"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-2">
              {!isPractice && (
                <button
                  onClick={skipQuestion}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 text-sm font-medium transition-colors"
                >
                  <SkipForwardIcon className="w-4 h-4" />
                  <span>Skip</span>
                </button>
              )}

              {currentQ < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQ((p) => p + 1)}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isRevealed
                      ? "bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332]"
                      : "bg-[color:var(--card)] border border-[color:var(--card-border)] hover:border-[#ff9900]"
                  }`}
                >
                  <span>Next</span>
                  <ChevronRightIcon className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => (isPractice ? submit() : setShowReviewModal(true))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] text-sm font-bold transition-colors shadow-md shadow-[#ff9900]/20"
                >
                  <AwardIcon className="w-4 h-4" />
                  <span>{isPractice ? "Finish Practice" : "Review & Submit"}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Sticky Desktop Navigator */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24">
          {renderNavigatorPanel()}
        </aside>
      </div>

      {/* Mobile Navigator Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[color:var(--background)] rounded-t-2xl sm:rounded-2xl p-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            {renderNavigatorPanel()}
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && !isPractice && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="surface-card rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-[#ff9900]/15 text-[#ff9900] flex items-center justify-center mx-auto mb-4">
              <PauseIcon className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold mb-2">Exam Paused</h3>
            <p className="text-sm text-[color:var(--muted)] mb-5">
              Timer is stopped and your progress is safely saved.
            </p>
            <div className="rounded-xl bg-[color:var(--card-elevated)] p-3 text-xs font-mono text-[color:var(--muted)] mb-6">
              {answeredCount}/{questions.length} answered · {formatTime(timeLeft)} remaining
            </div>
            <button
              onClick={() => setPaused(false)}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-bold transition-colors"
            >
              <PlayIcon className="w-4 h-4" />
              Resume Exam
            </button>
          </div>
        </div>
      )}

      {/* Pre-Submit Review Modal */}
      {showReviewModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowReviewModal(false)}
        >
          <div
            className="surface-card rounded-2xl p-6 max-w-lg w-full shadow-2xl animate-fade-in max-h-[88vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Ready to Submit?</h3>
              <button
                onClick={() => setShowReviewModal(false)}
                className="p-1.5 rounded-lg text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3">
                <p className="text-xl font-bold font-mono text-emerald-500">{answeredCount}</p>
                <p className="text-xs text-[color:var(--muted)]">Answered</p>
              </div>
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3">
                <p className="text-xl font-bold font-mono text-amber-500">
                  {unansweredQuestions.length}
                </p>
                <p className="text-xs text-[color:var(--muted)]">Unanswered</p>
              </div>
              <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 p-3">
                <p className="text-xl font-bold font-mono text-blue-500">
                  {flaggedQuestions.length}
                </p>
                <p className="text-xs text-[color:var(--muted)]">Flagged</p>
              </div>
            </div>

            {flaggedQuestions.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-2">
                  Flagged Questions (click to jump)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {flaggedQuestions.map((fq) => {
                    const idx = questions.indexOf(fq);
                    return (
                      <button
                        key={fq.id}
                        onClick={() => {
                          setCurrentQ(idx);
                          setShowReviewModal(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 border border-amber-500/30 text-xs font-bold font-mono hover:bg-amber-500/25"
                      >
                        Q{idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {unansweredQuestions.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--muted)] mb-2">
                  Unanswered Questions (click to jump)
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {unansweredQuestions.map((uq) => {
                    const idx = questions.indexOf(uq);
                    return (
                      <button
                        key={uq.id}
                        onClick={() => {
                          setCurrentQ(idx);
                          setShowReviewModal(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] text-xs font-bold font-mono hover:border-[#ff9900]"
                      >
                        Q{idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowReviewModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[color:var(--card-border)] font-medium text-sm hover:border-[#ff9900] transition-colors"
              >
                Keep Reviewing
              </button>
              <button
                onClick={submit}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-bold text-sm transition-colors"
              >
                Submit Exam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
