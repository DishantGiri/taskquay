"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { LEGAL_LINKS } from "@/lib/legal";
import { LandingFooter } from "./landing-footer";
import { LandingNav } from "./landing-nav";
import "./landing.css";

/** Legal pages in the homepage's frame: same navbar, footer and colors. */
export function LegalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <MotionConfig reducedMotion="user">
      <div className="tg-landing flex flex-col">
        <a href="#main" className="tg-btn tg-btn-primary fixed left-4 top-3 z-[60] -translate-y-24 focus:translate-y-0">
          Skip to content
        </a>
        <LandingNav />
        <main id="main" className="mx-auto grid w-full max-w-[1240px] flex-1 gap-10 px-5 pb-28 pt-28 md:px-8 md:pt-36 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2 lg:sticky lg:top-28 lg:flex-col lg:self-start">
            {LEGAL_LINKS.map((l) => {
              const current = pathname === l.href;
              return (
                <Link key={l.href} href={l.href} aria-current={current ? "page" : undefined} className="tg-link py-1" style={current ? { color: "var(--l-copper)" } : undefined}>
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <article className="tg-legal">{children}</article>
        </main>
        <LandingFooter />
      </div>
    </MotionConfig>
  );
}
