# AWS Cloud Practitioner (CLF-C02) Practice Tests

A free, interactive web application for preparing for the **AWS Certified Cloud Practitioner (CLF-C02)** exam — featuring **23 full-length practice exams** (1,102 questions), **14 topic-wise drills** (999 questions), **searchable quick revision notes**, and **domain-level performance analytics**.

**Live Site:** [https://deep-aws-cloud-practitioner.vercel.app/](https://deep-aws-cloud-practitioner.vercel.app/)

> **Note on Question Bank & Attribution:** **We sourced the original practice exam and topic-wise question bank from an open-source repository, and we built this full-stack Next.js web application, interactive quiz simulator, analytics dashboard, UI/UX redesign, and CLF-C02 answer verification/updates around those questions.**

---

## Key Features

- **23 Full-Length Practice Exams & 14 Topic Drills**: Covers Cloud Concepts, Security & Compliance, Technology, and Billing & Pricing.
- **Exam Mode & Practice Mode**:
  - **Exam Mode**: 60-minute countdown timer (with hide/show timer & pause/resume), question flagging, option strike-through to cross out distractors, and a pre-submit review modal.
  - **Practice Mode**: Untimed with instant answer feedback, optional single-choice auto-check, live accuracy counter, and inline explanations.
- **Auto-Save & Resume**: Active sessions are automatically saved in browser `localStorage` so you can resume right where you left off from the dashboard or navigation bar.
- **Retry Incorrect Questions**: After finishing any exam or topic drill, launch a focused drill containing only the questions you missed or skipped, or browse answers in single-question or scroll-all view.
- **Keyboard Shortcuts**:
  - `1–5` or `A–E`: Select/toggle options
  - `←` / `→`: Previous / Next question
  - `F`: Flag question for review
  - `S`: Skip question (Exam Mode)
  - `Enter`: Check answer / advance (Practice Mode)
  - `?`: Toggle shortcut help bar
- **CLF-C02 Verified Answers & Guidance**: Audited across all 972 unique questions to resolve conflicting answers and add `CLF-C02 Note` guidance for retired/renamed services (e.g., AWS Pricing Calculator, AWS Health Dashboard, AWS Elastic Disaster Recovery, AWS Application Migration Service, updated Penetration Testing policy).
- **Searchable Revision Notes (`/notes`)**: Built-in Quick Revision and Last-Minute Exam Notes viewer with live filtering and a sticky table of contents.
- **Performance Analytics (`/results`)**: Track score trends, pass rates, and AWS domain readiness across attempts (`Exams` vs `Topics`).
- **Light & Dark Themes**: Persisted theme preference applied before first paint with zero flicker.

---

## Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, Turbopack, standalone output)
- **UI**: [React 19](https://react.dev/) & [Tailwind CSS](https://tailwindcss.com/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Content Source**: Local Markdown files parsed at build/request time (`AWS-Certified-Cloud-Practitioner-Notes/` & revision markdown guides)

---

## Project Structure

```text
├── app/
│   ├── components/          # NavBar, ThemeProvider, Dashboards, Charts, NotesClient, Icons
│   ├── exam/[id]/           # Dynamic practice exam pages, QuizClient simulator, QuizReview
│   ├── topic/               # Topic-wise drills index and dynamic drill pages
│   ├── notes/               # Searchable CLF-C02 Quick Revision & Last-Minute Notes
│   ├── results/             # Score trend and AWS domain analytics
│   ├── opengraph-image.tsx  # Dynamic OpenGraph social preview image
│   ├── robots.ts            # Robots configuration
│   └── sitemap.ts           # Dynamic XML sitemap for all exams, topics, and notes
├── lib/
│   ├── domains.ts           # AWS CLF-C02 domain classifier
│   ├── exams.ts             # Practice exam loader
│   ├── topics.ts            # Topic-wise drill loader
│   ├── markdownQuiz.ts      # Shared quiz & explanation markdown parser
│   ├── notes.ts             # Revision notes markdown parser
│   ├── storage.ts           # Browser localStorage helpers for sessions & results
│   └── types.ts             # Shared TypeScript interfaces
├── AWS-Certified-Cloud-Practitioner-Notes/
│   ├── practice-exam/       # 23 full-length practice exams (Markdown)
│   └── topic-wise-exam/     # 14 topic-wise question sets (Markdown)
├── AWS-Cloud-Practitioner-Quick-Revision.md
├── AWS-Cloud-Practitioner-Last-Minute-Exam-Notes.md
└── AWS-Cloud-Practitioner.md
```

---

## Getting Started Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Type-check, lint, and build for production**:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
