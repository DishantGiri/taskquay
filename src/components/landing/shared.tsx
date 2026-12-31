"use client";

import { useReducedMotion } from "framer-motion";

export const LOGIN_HREF = "/login";
export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.taskquay.app";

export function PlayStoreBadge({ className = "" }: { className?: string }) {
  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Get it on Google Play"
      className={`inline-flex h-12 items-center gap-2.5 rounded-[10px] border border-[#A6A6A6]/50 bg-black px-4 text-white shadow-sm transition-transform duration-150 hover:-translate-y-[1px] hover:border-white/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--l-copper)] whitespace-nowrap ${className}`.trim()}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[26px] w-[26px] shrink-0"
        aria-hidden="true"
      >
        <path
          fill="#00D2FF"
          d="M3.609 1.814L13.792 12 3.61 22.186a1.73 1.73 0 0 1-.61-1.32V3.134c0-.52.23-.99.609-1.32z"
        />
        <path
          fill="#FFCE00"
          d="M17.207 8.585L13.792 12l3.415 3.415 3.854-2.189c.734-.417.734-1.463 0-1.88l-3.854-2.761z"
        />
        <path
          fill="#F4364C"
          d="M17.207 15.415L13.792 12 3.61 22.186c.418.366 1.032.456 1.564.154l12.033-6.925z"
        />
        <path
          fill="#00F076"
          d="M17.207 8.585L5.174 1.66c-.532-.302-1.146-.212-1.565.154L13.792 12l3.415-3.415z"
        />
      </svg>
      <span className="flex flex-col text-left leading-none">
        <span className="text-[9.5px] font-medium uppercase tracking-[0.06em] text-white/95">
          GET IT ON
        </span>
        <span className="mt-0.5 text-[17px] font-semibold tracking-[-0.02em] text-white">
          Google Play
        </span>
      </span>
    </a>
  );
}

/** Two halves of the Taskquay interlock mark, exported separately so they can move apart. */
export const MARK_TOP =
  "M9 17C9 11.48 13.48 7 19 7H30C32.21 7 34 8.79 34 11V14C34 16.21 32.21 18 30 18H20V28C20 30.21 18.21 32 16 32H13C10.79 32 9 30.21 9 28V17Z";
export const MARK_BOTTOM =
  "M39 31C39 36.52 34.52 41 29 41H18C15.79 41 14 39.21 14 37V34C14 31.79 15.79 30 18 30H28V20C28 17.79 29.79 16 32 16H35C37.21 16 39 17.79 39 20V31Z";

export const PEOPLE = {
  ananya: { initials: "AR", name: "Ananya Rao", color: "#B55E27" },
  dev: { initials: "DK", name: "Dev Kapoor", color: "#4E6E8E" },
  meera: { initials: "MS", name: "Meera Shah", color: "#6F7F4A" },
  rohan: { initials: "RV", name: "Rohan Verma", color: "#8A5A83" },
  sara: { initials: "SJ", name: "Sara Joseph", color: "#3F7A73" },
} as const;

export type PersonKey = keyof typeof PEOPLE;

export function Avatar({
  who,
  size = 24,
  ring = false,
}: {
  who: PersonKey;
  size?: number;
  ring?: boolean;
}) {
  const p = PEOPLE[who];
  return (
    <span
      className="tg-avatar"
      title={p.name}
      style={{
        width: size,
        height: size,
        background: p.color,
        fontSize: Math.max(9, size * 0.38),
        boxShadow: ring ? "0 0 0 2px var(--l-surface)" : undefined,
      }}
      aria-hidden="true"
    >
      {p.initials}
    </span>
  );
}

/**
 * True when the visitor prefers reduced motion. Scroll-linked sections fall back to
 * static layouts; framer's MotionConfig handles the rest.
 */
export function useCalm() {
  return useReducedMotion() ?? false;
}

export function SectionHeading({
  id,
  index,
  title,
  lede,
  className,
}: {
  id?: string;
  index: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="tg-mono tg-copper mb-4" aria-hidden="true">
        {index}
      </p>
      <h2 id={id} className="tg-h2">
        {title}
      </h2>
      {lede ? <p className="tg-lede mt-5">{lede}</p> : null}
    </div>
  );
}
