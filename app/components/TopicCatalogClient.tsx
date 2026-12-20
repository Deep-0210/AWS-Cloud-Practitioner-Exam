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
  BookOpenIcon,
  CheckCircleIcon,
  PlayIcon,
  RotateCcwIcon,
  SearchIcon,
  TargetIcon,
  TrashIcon,
} from "./Icons";

export interface TopicSummary {
  id: number;
  title: string;
  questionCount: number;
}

type TopicFilter = "all" | "not-started" | "in-progress" | "mastered" | "retry";

export default function TopicCatalogClient({ topics }: { topics: TopicSummary[] }) {
  const [results, setResults] = useState<ExamResult[]>([]);
  const [sessions, setSessions] = useState<Record<string, SavedQuizSession>>({});
  const [filter, setFilter] = useState<TopicFilter>("all");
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

  const topicStats = useMemo(() => {
    const map = new Map<number, { attempts: number; bestPct: number }>();
    for (const r of results) {
      if (inferResultKind(r) !== "topic") continue;
      const prev = map.get(r.examId);
      if (!prev) {
        map.set(r.examId, { attempts: 1, bestPct: r.percentage });
      } else {
        map.set(r.examId, {
          attempts: prev.attempts + 1,
          bestPct: Math.max(prev.bestPct, r.percentage),
        });
      }
    }
    return map;
  }, [results]);

  const activeTopicSessions = useMemo(() => {
    return Object.values(sessions)
      .filter((s) => s.kind === "topic")
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [sessions]);

  const totalQuestions = useMemo(
    () => topics.reduce((s, t) => s + t.questionCount, 0),
    [topics]
  );

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topics.filter((topic) => {
      const cleanTitle = topic.title.replace(/^Topic \d+:\s*/, "");
      if (q && !cleanTitle.toLowerCase().includes(q) && !String(topic.id).includes(q)) {
        return false;
      }
      const session = sessions[`topic-${topic.id}`];
      const st = topicStats.get(topic.id);
      if (filter === "in-progress") return Boolean(session);
      if (filter === "not-started") return !st && !session;
      if (filter === "mastered") return Boolean(st && st.bestPct >= 70);
      if (filter === "retry") return Boolean(st && st.bestPct < 70);
      return true;
    });
  }, [topics, query, filter, sessions, topicStats]);

  const masteredCount = useMemo(() => {
    return topics.filter((t) => (topicStats.get(t.id)?.bestPct || 0) >= 70).length;
  }, [topics, topicStats]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header card */}
      <section className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff9900]/10 border border-[#ff9900]/30 text-[#ff9900] text-xs font-semibold mb-3">
            <TargetIcon className="w-3.5 h-3.5" />
            <span>Targeted Concept Drills</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Topic-wise <span className="text-[#ff9900]">Practice Drills</span>
          </h1>
          <p className="text-[color:var(--muted)] mt-2 text-sm sm:text-base">
            {topics.length} focused modules · {totalQuestions} curated questions from the AWS Cloud Practitioner guide.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="rounded-xl bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] px-5 py-3.5 text-center">
            <p className="text-2xl font-bold font-mono text-emerald-500">
              {hydrated ? `${masteredCount}/${topics.length}` : `0/${topics.length}`}
            </p>
            <p className="text-xs text-[color:var(--muted)] mt-0.5">Topics Mastered</p>
          </div>
          <Link
            href="/notes"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[color:var(--card-border)] hover:border-[#ff9900] text-sm font-medium transition-colors"
          >
            <BookOpenIcon className="w-4 h-4 text-[#ff9900]" />
            <span>Read Notes</span>
          </Link>
        </div>
      </section>

      {/* Active Topic Sessions */}
      {hydrated && activeTopicSessions.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[color:var(--muted)]">
            Resume Topic Drill
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {activeTopicSessions.map((session) => {
              const answered = Object.values(session.answers).filter((a) => a.length > 0).length;
              const total = session.shuffledQuestions.length;
              return (
                <div
                  key={session.key}
                  className="surface-card rounded-xl p-4 border-l-4 border-l-[#ff9900] flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-mono text-[#ff9900] font-semibold">
                      {answered}/{total} answered
                    </span>
                    <h3 className="font-semibold truncate mt-0.5">
                      {session.examTitle.replace(/^Topic \d+:\s*/, "")}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/topic/${session.examId}`}
                      className="px-3.5 py-2 rounded-lg bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] text-xs font-bold transition-colors"
                    >
                      Resume
                    </Link>
                    <button
                      onClick={() => clearQuizSession("topic", session.examId)}
                      className="p-2 rounded-lg border border-[color:var(--card-border)] text-[color:var(--muted)] hover:text-red-500 transition-colors"
                      title="Discard saved progress"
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

      {/* Search & Filters */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All Topics" },
              { key: "not-started", label: "Not Started" },
              { key: "in-progress", label: "In Progress" },
              { key: "mastered", label: "Mastered" },
              { key: "retry", label: "Needs Review" },
            ] as { key: TopicFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                filter === tab.key
                  ? "bg-[#ff9900] text-[#1a2332] border-[#ff9900]"
                  : "bg-[color:var(--card)] text-[color:var(--muted)] border-[color:var(--card-border)] hover:border-[#ff9900]/50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <SearchIcon className="w-4 h-4 text-[color:var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topic (e.g. IAM, S3)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] text-sm focus:outline-none focus:border-[#ff9900] transition-colors"
          />
        </div>
      </section>

      {/* Topics Grid */}
      {filteredTopics.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="text-[color:var(--muted)] mb-3">No topics match your search or filter.</p>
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
          {filteredTopics.map((topic) => {
            const cleanTitle = topic.title.replace(/^Topic \d+:\s*/, "");
            const st = hydrated ? topicStats.get(topic.id) : undefined;
            const session = hydrated ? sessions[`topic-${topic.id}`] : undefined;
            const sessionAnswered = session
              ? Object.values(session.answers).filter((a) => a.length > 0).length
              : 0;
            const mastered = st && st.bestPct >= 70;

            return (
              <Link
                key={topic.id}
                href={`/topic/${topic.id}`}
                className="card-gradient rounded-2xl p-5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl font-bold font-mono flex items-center justify-center text-sm transition-colors ${
                        mastered
                          ? "bg-emerald-500/15 text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white"
                          : "bg-[#ff9900]/12 text-[#ff9900] group-hover:bg-[#ff9900] group-hover:text-[#1a2332]"
                      }`}
                    >
                      {String(topic.id).padStart(2, "0")}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {session && (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/12 text-blue-500 font-semibold border border-blue-500/25">
                          <PlayIcon className="w-2.5 h-2.5" />
                          {sessionAnswered}/{topic.questionCount}
                        </span>
                      )}
                      {st && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${
                            mastered
                              ? "bg-emerald-500/12 text-emerald-500 border-emerald-500/25"
                              : "bg-amber-500/12 text-amber-500 border-amber-500/25"
                          }`}
                        >
                          {mastered ? (
                            <CheckCircleIcon className="w-3 h-3" />
                          ) : (
                            <RotateCcwIcon className="w-3 h-3" />
                          )}
                          {st.bestPct}%
                        </span>
                      )}
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[color:var(--card-elevated)] text-[color:var(--muted)] font-mono font-medium">
                        {topic.questionCount}Q
                      </span>
                    </div>
                  </div>

                  <h2 className="font-semibold text-lg mt-3.5 group-hover:text-[#ff9900] transition-colors">
                    {cleanTitle}
                  </h2>
                </div>

                <div className="mt-4 pt-3 border-t border-[color:var(--card-border)] flex items-center justify-between text-xs">
                  <span className="text-[color:var(--muted)]">
                    {st ? `${st.attempts} ${st.attempts === 1 ? "attempt" : "attempts"}` : "Topic Focus"}
                  </span>
                  <span className="font-semibold text-[#ff9900]">
                    {session ? "Resume →" : st ? "Practice Again →" : "Start Drill →"}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
