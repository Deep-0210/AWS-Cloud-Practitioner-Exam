"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "./ThemeProvider";
import {
  CloudIcon,
  BookOpenIcon,
  BarChartIcon,
  FileTextIcon,
  SunIcon,
  MoonIcon,
  MenuIcon,
  XIcon,
  GridIcon,
} from "./Icons";
import { getAllSavedSessions, STORAGE_EVENT } from "@/lib/storage";

const NAV_ITEMS = [
  { href: "/", label: "Exams", icon: GridIcon, match: (p: string) => p === "/" || p.startsWith("/exam") },
  { href: "/topic", label: "Topics", icon: BookOpenIcon, match: (p: string) => p.startsWith("/topic") },
  { href: "/notes", label: "Revision Notes", icon: FileTextIcon, match: (p: string) => p.startsWith("/notes") },
  { href: "/results", label: "Analytics", icon: BarChartIcon, match: (p: string) => p.startsWith("/results") },
];

export default function NavBar() {
  const pathname = usePathname();
  const { dark, mounted, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSessions, setActiveSessions] = useState(0);

  useEffect(() => {
    const sync = () => {
      setActiveSessions(Object.keys(getAllSavedSessions()).length);
    };
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 bg-[#1a2332]/95 backdrop-blur-md text-white border-b border-white/10 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-[#ff9900] text-[#1a2332] flex items-center justify-center shadow-md shadow-[#ff9900]/20 group-hover:scale-105 transition-transform">
              <CloudIcon className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-base tracking-tight text-white block whitespace-nowrap">
                AWS <span className="text-[#ff9900]">CLF-C02</span>
              </span>
              <span className="text-[11px] text-slate-400 hidden lg:block whitespace-nowrap">
                Cloud Practitioner Prep
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white/10 text-[#ff9900]"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.href === "/" && activeSessions > 0 && (
                    <span
                      title={`${activeSessions} saved session(s) in progress`}
                      className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#ff9900] text-[#1a2332]"
                    >
                      {activeSessions}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition-colors text-xs font-medium"
            aria-label="Toggle color theme"
            title={mounted ? (dark ? "Switch to light mode" : "Switch to dark mode") : "Toggle theme"}
          >
            {mounted ? (
              dark ? (
                <>
                  <SunIcon className="w-4 h-4 text-[#ff9900]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <MoonIcon className="w-4 h-4 text-slate-300" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )
            ) : (
              <span className="w-4 h-4 block" />
            )}
          </button>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <XIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-white/10 bg-[#151e2c] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#ff9900]/15 text-[#ff9900]"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.href === "/" && activeSessions > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#ff9900] text-[#1a2332]">
                    {activeSessions} saved
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
