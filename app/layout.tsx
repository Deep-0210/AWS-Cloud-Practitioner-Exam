import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import ThemeProvider from "./components/ThemeProvider";
import NavBar from "./components/NavBar";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const SITE_URL = "https://deep-aws-cloud-practitioner.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "AWS Cloud Practitioner Practice Tests",
  title: {
    default: "AWS Cloud Practitioner Practice Tests (CLF-C02) – Free Mock Exams",
    template: "%s | AWS CLF-C02 Practice Tests",
  },
  description:
    "Free AWS Certified Cloud Practitioner (CLF-C02) practice exams with 23 full-length mock tests, 14 topic drills, 1,100+ verified MCQ questions, instant feedback, domain analytics, and revision notes.",
  keywords: [
    "AWS Cloud Practitioner practice test",
    "CLF-C02 practice exam",
    "AWS Certified Cloud Practitioner questions",
    "AWS practice MCQ",
    "AWS cloud practitioner free exam",
    "AWS CLF-C02 mock test",
    "AWS certification practice",
    "AWS CLF-C02 revision notes",
    "AWS Cloud Practitioner topic quiz",
  ],
  authors: [{ name: "Deep", url: "https://github.com/Deep-0210" }],
  creator: "Deep",
  category: "Education",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "AWS Cloud Practitioner Practice Tests (CLF-C02)",
    title: "AWS Cloud Practitioner Practice Tests (CLF-C02) – Free Mock Exams",
    description:
      "23 full-length AWS CLF-C02 mock exams and 14 topic-wise drills with instant feedback, auto-save, domain analytics, and quick revision notes.",
  },
  twitter: {
    card: "summary_large_image",
    title: "AWS Cloud Practitioner Practice Tests (CLF-C02)",
    description:
      "23 full-length AWS CLF-C02 mock exams, 14 topic drills, domain analytics, and quick revision notes. Free, no sign-up required.",
  },
};

const themeScript = `
(function() {
  try {
    var saved = localStorage.getItem('theme');
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col`}>
        <ThemeProvider>
          <NavBar />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            {children}
          </main>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
