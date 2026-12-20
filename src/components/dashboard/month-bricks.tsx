"use client";

import Link from "next/link";
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { MonthOverview } from "@/lib/reports/monthly-types";

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * The month as built work: one brick per finished task, stacked on the day it
 * was finished. Bricks open their task; `project` dims everything else.
 */
export function MonthBricks({
  from,
  to,
  done,
  project,
  working,
}: {
  from: Date;
  to: Date;
  done: MonthOverview["done"];
  project: string | null;
  working: boolean;
}) {
  const days = useMemo(() => {
    const byDay = new Map<string, MonthOverview["done"]>();
    for (const t of done) {
      const key = dayKey(new Date(t.completedAt));
      byDay.set(key, [...(byDay.get(key) ?? []), t]);
    }
    const list: { date: Date; tasks: MonthOverview["done"] }[] = [];
    for (let d = new Date(from); d <= to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      list.push({ date: d, tasks: byDay.get(dayKey(d)) ?? [] });
    }
    return list;
  }, [from, to, done]);

  const tallest = Math.max(1, ...days.map((d) => d.tasks.length));
  // Tall days shrink the bricks a little instead of growing the page.
  const height = Math.max(6, Math.min(20, Math.floor(168 / tallest) - 3));
  const today = dayKey(new Date());
  const long = days.length > 45;
  let order = 0;

  return (
    <div className="overflow-x-auto pb-1">
      <ol
        aria-label="Finished tasks by day"
        className="grid items-end gap-x-[3px] sm:gap-x-1.5"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(${long ? 9 : 7}px, 1fr))`, minHeight: 120 }}
      >
        {days.map(({ date, tasks }) => {
          const isToday = dayKey(date) === today;
          const label = date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
          return (
            <li key={date.getTime()} aria-label={`${label}: ${tasks.length} finished`} className="flex h-full flex-col justify-end">
              <div className="flex flex-col-reverse gap-[3px]">
                {tasks.map((t) => (
                  <Link
                    key={`${t.id}-${t.title}`}
                    href={`/tasks?taskId=${t.id}`}
                    title={`${t.title}\n${t.project}, ${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                    aria-label={`${t.title}, ${t.project}`}
                    style={{ height, animationDelay: working ? `${(order++ % 24) * 70}ms` : undefined }}
                    className={cn(
                      "block rounded-[3px] bg-primary transition-opacity duration-150 hover:bg-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      project && t.project !== project && "opacity-20",
                      working && "motion-safe:animate-pulse"
                    )}
                  />
                ))}
              </div>
              <div className="mt-[3px] h-[3px] rounded-full bg-border" />
              <span
                className={cn(
                  "mt-2 flex justify-center text-[11px] tabular-nums leading-none text-muted-foreground",
                  isToday && "font-bold text-foreground",
                  date.getDate() !== 1 && date.getDate() % 5 !== 0 && (long ? "invisible overflow-hidden" : "max-sm:invisible max-sm:overflow-hidden")
                )}
              >
                {date.getDate()}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
