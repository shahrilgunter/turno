import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { SessionNav } from "@/components/session-nav";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Turno replica",
  description: "Cleaning scheduling for short-term rentals (build preview)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-on-accent"
        >
          Skip to content
        </a>
        <header className="flex h-16 items-center justify-between border-b border-border px-6">
          <span className="text-lg font-semibold">Turno replica</span>
          <nav aria-label="Main" className="flex gap-4 text-sm">
            <Link href="/jobs" className="text-text hover:underline">
              Jobs
            </Link>
            <Link href="/properties" className="text-text hover:underline">
              Properties
            </Link>
            <Link href="/team" className="text-text hover:underline">
              Team
            </Link>
            <Link href="/my-jobs" className="text-text hover:underline">
              My jobs
            </Link>
            <Suspense fallback={null}>
              <SessionNav />
            </Suspense>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1152px] flex-1 px-6 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
