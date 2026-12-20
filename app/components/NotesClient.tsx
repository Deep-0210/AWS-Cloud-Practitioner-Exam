"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { NoteSection, StudyNotesData } from "@/lib/notes";
import { BookOpenIcon, FileTextIcon, SearchIcon } from "./Icons";

function renderFormattedText(text: string) {
  // Split on **bold** and `code` segments safely without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[color:var(--foreground)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-[color:var(--card-elevated)] border border-[color:var(--card-border)] font-mono text-xs text-[#ff9900]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function filterSections(sections: NoteSection[], query: string): NoteSection[] {
  const q = query.trim().toLowerCase();
  if (!q) return sections;

  const matched: NoteSection[] = [];
  for (const sec of sections) {
    const titleMatches = sec.title.toLowerCase().includes(q);
    const items = titleMatches
      ? sec.items
      : sec.items.filter((it) => it.toLowerCase().includes(q));
    const subsections = sec.subsections
      .map((sub) => {
        const subMatches = titleMatches || sub.title.toLowerCase().includes(q);
        const subItems = subMatches
          ? sub.items
          : sub.items.filter((it) => it.toLowerCase().includes(q));
        return { ...sub, items: subItems };
      })
      .filter((sub) => sub.items.length > 0 || sub.title.toLowerCase().includes(q));

    if (titleMatches || items.length > 0 || subsections.length > 0) {
      matched.push({ ...sec, items, subsections });
    }
  }
  return matched;
}

export default function NotesClient({ data }: { data: StudyNotesData }) {
  const [tab, setTab] = useState<"quick" | "lastMinute">("quick");
  const [query, setQuery] = useState("");

  const activeSections = tab === "quick" ? data.quickRevision : data.lastMinute;

  const filtered = useMemo(
    () => filterSections(activeSections, query),
    [activeSections, query]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <section className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff9900]/12 border border-[#ff9900]/30 text-[#ff9900] text-xs font-semibold mb-3">
            <FileTextIcon className="w-3.5 h-3.5" />
            <span>Study Reference</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            AWS <span className="text-[#ff9900]">Revision Notes</span>
          </h1>
          <p className="text-sm sm:text-base text-[color:var(--muted)] mt-2">
            Distilled cheat-sheets and last-minute cues for CLF-C02 services, pricing, and security.
          </p>
        </div>

        <Link
          href="/topic"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff9900] hover:bg-[#e88a00] text-[#1a2332] font-semibold text-sm transition-colors self-start md:self-center shrink-0"
        >
          <BookOpenIcon className="w-4 h-4" />
          Practice Topics
        </Link>
      </section>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex rounded-xl p-1 bg-[color:var(--card)] border border-[color:var(--card-border)] self-start">
          <button
            onClick={() => setTab("quick")}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              tab === "quick"
                ? "bg-[#ff9900] text-[#1a2332]"
                : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
            }`}
          >
            Quick Revision ({data.quickRevision.length})
          </button>
          <button
            onClick={() => setTab("lastMinute")}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              tab === "lastMinute"
                ? "bg-[#ff9900] text-[#1a2332]"
                : "text-[color:var(--muted)] hover:text-[color:var(--foreground)]"
            }`}
          >
            Last-Minute Notes ({data.lastMinute.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <SearchIcon className="w-4 h-4 text-[color:var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search service or concept (e.g. KMS, EFS)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[color:var(--card)] border border-[color:var(--card-border)] text-sm focus:outline-none focus:border-[#ff9900] transition-colors"
          />
        </div>
      </div>

      {/* Content + Sticky TOC */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="text-[color:var(--muted)] mb-3">No matching notes found for &ldquo;{query}&rdquo;.</p>
          <button
            onClick={() => setQuery("")}
            className="text-sm font-semibold text-[#ff9900] hover:underline"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 surface-card rounded-2xl p-4 max-h-[75vh] overflow-y-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[color:var(--muted)] mb-3">
              Contents ({filtered.length})
            </h2>
            <nav className="space-y-1">
              {filtered.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="block px-3 py-1.5 rounded-lg text-xs font-medium text-[color:var(--muted)] hover:text-[#ff9900] hover:bg-[color:var(--card-elevated)] transition-colors truncate"
                >
                  {sec.title}
                </a>
              ))}
            </nav>
          </aside>

          <div className="lg:col-span-8 space-y-4">
            {filtered.map((sec) => (
              <article
                key={sec.id}
                id={sec.id}
                className="surface-card rounded-2xl p-5 sm:p-6 scroll-mt-24 space-y-4"
              >
                <h2 className="text-lg sm:text-xl font-bold text-[#ff9900] border-b border-[color:var(--card-border)] pb-3">
                  {sec.title}
                </h2>

                {sec.items.length > 0 && (
                  <ul className="space-y-2 text-sm leading-relaxed text-[color:var(--muted)]">
                    {sec.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff9900] mt-2 shrink-0" />
                        <span>{renderFormattedText(item)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {sec.subsections.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-1">
                    {sec.subsections.map((sub, sIdx) => (
                      <div
                        key={sIdx}
                        className="rounded-xl p-4 bg-[color:var(--card-elevated)] border border-[color:var(--card-border)]"
                      >
                        <h3 className="text-sm font-bold mb-2">{sub.title}</h3>
                        <ul className="space-y-1.5 text-sm leading-relaxed text-[color:var(--muted)]">
                          {sub.items.map((item, iIdx) => (
                            <li key={iIdx} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#ff9900]/75 mt-2 shrink-0" />
                              <span>{renderFormattedText(item)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
