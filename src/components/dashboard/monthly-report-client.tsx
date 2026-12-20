"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MonthBricks } from "@/components/dashboard/month-bricks";
import { cn } from "@/lib/utils";
import { WHY_LABEL, type MonthlyReport, type MonthlyReportRow, type MonthOverview } from "@/lib/reports/monthly-types";

type Draft = MonthlyReport & { title: string };
type Range = { from: string; to: string };

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localDay = (value: string, addDays = 0) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y!, m! - 1, d! + addDays);
};
const monthOf = (date: Date, offset = 0): Range => ({
  from: ymd(new Date(date.getFullYear(), date.getMonth() + offset, 1)),
  to: ymd(new Date(date.getFullYear(), date.getMonth() + offset + 1, 0)),
});
const isWholeMonth = (r: Range) => monthOf(localDay(r.from)).from === r.from && monthOf(localDay(r.from)).to === r.to;
const periodName = (r: Range) => {
  if (isWholeMonth(r)) return localDay(r.from).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const short = (v: string) => localDay(v).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${short(r.from)} to ${short(r.to)}, ${localDay(r.to).getFullYear()}`;
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const EMPTY_ROW: MonthlyReportRow = { did: "", improved: "", before: "", after: "", impact: "", evidence: "" };

/** Text you can edit in place. Looks like the document until you touch it. */
function EditableText({ label, showLabel = true, value, placeholder, onChange, className }: { label: string; showLabel?: boolean; value: string; placeholder?: string; onChange: (v: string) => void; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);
  return (
    <label className="block">
      <span className={cn("mb-1 block text-[12.5px] text-muted-foreground", !showLabel && "sr-only")}>{label}</span>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "-mx-2 block w-[calc(100%+1rem)] resize-none overflow-hidden rounded-lg bg-transparent px-2 py-1 text-[14px] leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 hover:bg-muted/60 focus:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60",
          className
        )}
      />
    </label>
  );
}

/** Evidence reads as links; editing shows the raw lines. */
function Evidence({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const links = value
    .split("\n")
    .map((line) => line.match(/^[-\s]*(.*?):?\s*(https?:\/\/\S+)\s*$/i))
    .filter((m): m is RegExpMatchArray => Boolean(m));
  const allLinks = links.length > 0 && links.length === value.split("\n").filter((l) => l.trim()).length;
  if (editing || !allLinks) {
    return <EditableText label="Evidence" value={value} placeholder="Paste a link" onChange={onChange} className="break-all text-[13px]" />;
  }
  return (
    <div>
      <div className="mb-1.5 flex items-baseline gap-3 text-[12.5px] text-muted-foreground">
        Evidence
        <button type="button" onClick={() => setEditing(true)} className="rounded underline underline-offset-2 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
          Edit links
        </button>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {links.map((m, i) => (
          <li key={i}>
            <a href={m[2]} target="_blank" rel="noopener noreferrer" className="text-[13.5px] font-medium text-primary underline-offset-4 hover:underline">
              {m[1] || m[2]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MonthlyReportClient({ people }: { people: { id: string; name: string; avatarUrl: string | null }[] }) {
  const me = people[0]!;
  const [personId, setPersonId] = useState(me.id);
  const [range, setRange] = useState<Range>(() => monthOf(new Date()));
  const [custom, setCustom] = useState(false);
  const [month, setMonth] = useState<MonthOverview | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [writing, setWriting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [project, setProject] = useState<string | null>(null);

  const person = people.find((p) => p.id === personId) ?? me;
  const isMe = person.id === me.id;
  const firstName = person.name.split(" ")[0];
  const valid = Boolean(range.from && range.to && range.from <= range.to);
  const storageKey = `taskquay-monthly-report:${personId}:${range.from}:${range.to}`;
  const period = valid ? periodName(range) : "";

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    setMonth(null);
    setLoadError(false);
    setProject(null);
    const query = new URLSearchParams({
      userId: personId,
      from: localDay(range.from).toISOString(),
      to: localDay(range.to, 1).toISOString(),
    });
    fetch(`/api/reports/monthly?${query}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setMonth((await res.json()).data as MonthOverview);
      })
      .catch(() => !controller.signal.aborted && setLoadError(true));
    return () => controller.abort();
  }, [personId, range.from, range.to, valid, attempt]);

  // Edits stay in this browser until the report is written again.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      const parsed = saved ? (JSON.parse(saved) as Draft) : null;
      setDraft(parsed?.rows?.length ? parsed : null);
    } catch {
      setDraft(null);
    }
  }, [storageKey]);
  const save = (next: Draft) => {
    setDraft(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage is full or blocked: the report still works until the page closes.
    }
  };
  const setRow = (i: number, key: keyof MonthlyReportRow, value: string) =>
    draft && save({ ...draft, rows: draft.rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)) });

  const projects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of month?.done ?? []) counts.set(t.project, (counts.get(t.project) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [month]);

  const write = async () => {
    if (draft && !window.confirm("Write the report again? This replaces your edits.")) return;
    setWriting(true);
    try {
      const res = await fetch("/api/reports/monthly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: personId,
          from: localDay(range.from).toISOString(),
          to: localDay(range.to, 1).toISOString(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) throw new Error(json?.error || "Couldn't write the report. Try again.");
      save({ ...(json.data as MonthlyReport), title: `${person.name} - Monthly Report - ${period}` });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't write the report. Try again.");
    } finally {
      setWriting(false);
    }
  };

  const exportExcel = async () => {
    if (!draft) return;
    setExporting(true);
    const title = draft.title.trim() || "Monthly Report";
    try {
      const res = await fetch("/api/reports/monthly/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, rows: draft.rows, why: draft.why }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Export failed. Try again.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/[\\/:*?"<>|]+/g, " ")}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const who = isMe ? "You" : firstName;
  const finished = month?.done.length ?? 0;
  const nothing = month !== null && finished === 0;
  const headline = loadError
    ? "This month didn’t load"
    : !month
      ? period
      : nothing
        ? `Nothing finished in ${period}${range.to >= ymd(new Date()) ? " yet" : ""}`
        : `${who} finished ${plural(finished, "task")} in ${period}`;
  const last = month?.lastFinishedAt ? monthOf(new Date(month.lastFinishedAt)) : null;

  return (
    <div className="mx-auto max-w-[1180px]">
      {/* Whose month, and which one */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {people.length > 1 ? (
          <Select value={personId} onValueChange={setPersonId} disabled={writing}>
            <SelectTrigger aria-label="Person" className="h-11 w-auto min-w-[200px] max-w-full gap-3 pl-1.5">
              <span className="flex min-w-0 items-center gap-2.5">
                <UserAvatar name={person.name} avatarUrl={person.avatarUrl} seed={person.id} size="sm" />
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {people.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.id === me.id ? `${p.name} (you)` : p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="flex items-center gap-2.5 text-[14px] font-medium">
            <UserAvatar name={person.name} avatarUrl={person.avatarUrl} seed={person.id} size="sm" />
            {person.name}
          </span>
        )}

        <div className="flex flex-wrap items-center gap-1 max-sm:w-full max-sm:justify-between">
          {custom ? (
            <>
              <Input type="date" aria-label="From" value={range.from} disabled={writing} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className="w-[172px]" />
              <span className="px-1 text-[13px] text-muted-foreground">to</span>
              <Input type="date" aria-label="To" value={range.to} min={range.from} disabled={writing} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} className="w-[172px]" />
            </>
          ) : (
            <>
              <Button type="button" variant="ghost" size="icon" aria-label="Previous month" disabled={writing} onClick={() => setRange(monthOf(localDay(range.from), -1))}>
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <span className="min-w-[138px] text-center max-sm:min-w-0 text-[14px] font-medium tabular-nums">{period}</span>
              <Button type="button" variant="ghost" size="icon" aria-label="Next month" disabled={writing || range.to >= ymd(new Date())} onClick={() => setRange(monthOf(localDay(range.from), 1))}>
                <ChevronRight className="h-5 w-5" />
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            className="max-sm:px-1.5"
            disabled={writing}
            onClick={() => {
              if (custom) setRange(monthOf(valid ? localDay(range.to) : new Date()));
              setCustom(!custom);
            }}
          >
            {custom ? "Use whole months" : "Choose dates"}
          </Button>
        </div>
      </div>

      {/* The month itself */}
      <section aria-live="polite" className="mt-10">
        <h1 className="max-w-[20ch] text-[clamp(2rem,4.6vw,3.5rem)] font-bold leading-[1.04] tracking-[-0.035em] [text-wrap:balance]">{headline}</h1>
        {nothing && (
          <p className="mt-4 text-[15px] text-muted-foreground">
            {month.inProgress > 0 ? `${plural(month.inProgress, "task")} still in progress. ` : ""}
            {last ? (
              <>
                The last finished work was in {periodName(last)}.{" "}
                <button type="button" onClick={() => { setCustom(false); setRange(last); }} className="font-medium text-primary underline underline-offset-4">
                  Open {localDay(last.from).toLocaleDateString("en-US", { month: "long" })}
                </button>
              </>
            ) : (
              "Tasks appear here when they’re assigned and marked Done."
            )}
          </p>
        )}
        {loadError && (
          <Button type="button" variant="outline" className="mt-5" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </Button>
        )}

        {valid && !loadError && (
          <div className={cn("mt-8 transition-opacity", !month && "opacity-50")}>
            <MonthBricks from={localDay(range.from)} to={localDay(range.to)} done={month?.done ?? []} project={project} working={writing} />
          </div>
        )}

        {projects.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2" onMouseLeave={() => setProject(null)}>
            {projects.map(([name, count]) => (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={project === name}
                  onMouseEnter={() => setProject(name)}
                  onFocus={() => setProject(name)}
                  onBlur={() => setProject(null)}
                  className={cn("rounded text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring", project && project !== name ? "text-muted-foreground" : "text-foreground")}
                >
                  {name} <span className="font-bold tabular-nums">{count}</span>
                </button>
              </li>
            ))}
            {(month?.inProgress ?? 0) > 0 && <li className="text-[14px] text-muted-foreground">{month!.inProgress} still in progress</li>}
          </ul>
        )}
      </section>

      {/* Turning it into a report */}
      {month && (finished > 0 || month.inProgress > 0) && (
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
          {draft ? (
            <>
              <Button type="button" size="lg" disabled={exporting || writing} onClick={() => void exportExcel()}>
                {exporting ? "Exporting…" : "Export to Excel"}
              </Button>
              <Button type="button" size="lg" variant="outline" disabled={writing} onClick={() => void write()}>
                {writing ? "Writing…" : "Write again"}
              </Button>
            </>
          ) : (
            <Button type="button" size="lg" disabled={writing} onClick={() => void write()}>
              {writing ? "Writing the report…" : "Write the report"}
            </Button>
          )}
          <p className="max-w-[56ch] text-[13px] leading-relaxed text-muted-foreground">
            {writing
              ? "Reading every task. This can take up to a minute."
              : draft
                ? draft.ai
                  ? `AI wrote this from the tasks above. Check every line, especially Before and After.${draft.notCovered ? ` ${plural(draft.notCovered, "finished task")} didn’t make it in.` : ""}`
                  : "AI wasn’t available, so this lists the finished tasks. Fill in the rest, or write it again later."
                : "AI groups these tasks into a report you can edit. Their titles and descriptions are sent to the AI service."}
          </p>
        </div>
      )}

      {/* The report */}
      {draft && (
        <article aria-label="Report" className={cn("mt-12 rounded-[22px] border border-border bg-card px-5 py-7 sm:px-10 sm:py-10", writing && "pointer-events-none opacity-40")}>
          <EditableText label="Report title" showLabel={false} value={draft.title} onChange={(v) => save({ ...draft, title: v.replace(/\n/g, " ").slice(0, 160) })} className="text-[20px] font-bold leading-snug tracking-[-0.015em]" />

          {draft.rows.map((row, i) => (
            <section key={i} aria-label={`Row ${i + 1}`} className="group relative mt-8 border-t border-border pt-8">
              <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.2fr)]">
                <div className="space-y-6">
                  <EditableText label="What did you do?" value={row.did} placeholder="What you finished" onChange={(v) => setRow(i, "did", v)} className="text-[16.5px] font-medium leading-[1.6]" />
                  <Evidence value={row.evidence} onChange={(v) => setRow(i, "evidence", v)} />
                </div>
                <div className="space-y-7">
                  <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                    <EditableText label="Before" value={row.before} placeholder="How was it before?" onChange={(v) => setRow(i, "before", v)} className="text-muted-foreground" />
                    <EditableText label="After" value={row.after} placeholder="How is it now?" onChange={(v) => setRow(i, "after", v)} />
                  </div>
                  <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                    <EditableText label="What did it improve?" value={row.improved} placeholder="What got better" onChange={(v) => setRow(i, "improved", v)} />
                    <EditableText label="Quantifiable impact" value={row.impact} placeholder="Numbers you can prove" onChange={(v) => setRow(i, "impact", v)} className="font-semibold" />
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove row ${i + 1}`}
                title="Remove this row"
                onClick={() => save({ ...draft, rows: draft.rows.filter((_, j) => j !== i) })}
                className="absolute right-0 top-4 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring sm:-right-6"
              >
                <X className="h-4 w-4" />
              </button>
            </section>
          ))}

          <div className="mt-8 border-t border-border pt-6">
            <Button type="button" variant="ghost" className="-ml-3" disabled={draft.rows.length >= 30} onClick={() => save({ ...draft, rows: [...draft.rows, EMPTY_ROW] })}>
              Add work that isn’t in Taskquay
            </Button>
          </div>

          <div className="mt-6 max-w-[68ch] border-t border-border pt-8">
            <EditableText label={WHY_LABEL} value={draft.why} placeholder="Say it in your own words" onChange={(v) => save({ ...draft, why: v })} className="text-[17px] leading-[1.65]" />
          </div>
        </article>
      )}
    </div>
  );
}
