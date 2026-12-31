import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LEGAL_LINKS } from "@/lib/legal";
import { LOGIN_HREF, PLAY_STORE_URL } from "./shared";

/** Footer shared by the homepage and the legal pages. */
export function LandingFooter() {
  return (
    <footer className="border-t" style={{ borderColor: "var(--l-line)" }}>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 py-8 text-[0.86rem] sm:flex-row sm:items-center sm:justify-between md:px-8" style={{ color: "var(--l-muted)" }}>
        <BrandLogo size="sm" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={LOGIN_HREF} className="tg-link">
            Sign in
          </Link>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="tg-link"
          >
            Google Play
          </a>
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="tg-link">
              {l.label}
            </Link>
          ))}
          <span>© {new Date().getFullYear()} Taskquay</span>
        </div>
      </div>
    </footer>
  );
}
