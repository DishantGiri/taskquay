"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  REPORT_COLUMNS,
  WHY_LABEL,
  type MonthlyReport,
  type MonthlyReportRow,
} from "@/lib/reports/monthly-types";

type Draft = MonthlyReport & { title: string };

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthRange = (offset: number) => {
  const now = new Date();
  return {
    from: ymd(new Date(now.getFullYear(), now.getMonth() + offset, 1)),
    to: ymd(new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)),
  };
};
const localDay = (value: string, addDays = 0) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y!, m! - 1, d! + addDays);
};
const periodName = (from: string, to: string) => {
  const a = localDay(from);
  const b = localDay(to);
  const wholeMonth = a.getDate() === 1 && ymd(new Date(a.getFullYear(), a.getMonth() + 1, 0)) === to;
  if (wholeMonth) return a.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${short(a)} to ${short(b)}, ${b.getFullYear()}`;
};
const EMPTY_ROW: MonthlyReportRow = { did: "", improved: "", before: "", after: "", impact: "", evidence: "" };

/** A cell that grows with its text, like the sheet it replaces. */
function Cell({ value, label, onChange, className }: { value: string; label: string; onChange: (v: string) => void; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={3}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "block min-h-full w-full resize-none bg-transparent px-3 py-2.5 text-[13px] leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B55E27]/50 dark:focus-visible:ring-[#E29763]/50",
        className
      )}
    />
  );
}

export function MonthlyReportClient({ people }: { people: { id: string; name: string }[] }) {
  const [personId, setPersonId] = useState(people[0]!.id);
  const [range, setRange] = useState(() => monthRange(0));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);

  const person = people.find((p) => p.id === personId) ?? people[0]!;
  const storageKey = `taskquay-monthly-report:${personId}:${range.from}:${range.to}`;
  const validRange = Boolean(range.from && range.to && range.from <= range.to);

  // Edits stay in this browser until the report is made again.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setDraft(saved ? (JSON.parse(saved) as Draft) : null);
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

  const generate = async () => {
    if (draft?.rows.length && !window.confirm("Make the report again? This replaces your edits.")) return;
    setBusy(true);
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
      if (!res.ok || !json?.data) throw new Error(json?.error || "Couldn't make the report. Try again.");
      save({ ...(json.data as MonthlyReport), title: `${person.name} - Monthly Report - ${periodName(range.from, range.to)}` });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't make the report. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const exportExcel = async () => {
    if (!draft) return;
    setExporting(true);
    try {
      const res = await fetch("/api/reports/monthly/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: draft.title.trim() || "Monthly Report", rows: draft.rows, why: draft.why }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Export failed. Try again.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(draft.title.trim() || "Monthly Report").replace(/[\\/:*?"<>|]+/g, " ")}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const setRow = (i: number, key: keyof MonthlyReportRow, value: string) =>
    draft && save({ ...draft, rows: draft.rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)) });

  const presets = [
    { label: "This month", range: monthRange(0) },
    { label: "Last month", range: monthRange(-1) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">Monthly Report</h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          A draft of one month&apos;s work, written from completed tasks. Check it, edit it, then export it to Excel.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {people.length > 1 && (
          <label className="space-y-1.5 text-[12px] font-medium">
            <span className="block">Person</span>
            <Select value={personId} onValueChange={setPersonId} disabled={busy}>
              <SelectTrigger className="h-10 w-[220px]" aria-label="Person">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {people.map((p, i) => (
                  <SelectItem key={p.id} value={p.id}>
                    {i === 0 ? `${p.name} (me)` : p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        )}
        <label className="space-y-1.5 text-[12px] font-medium">
          <span className="block">From</span>
          <Input type="date" value={range.from} disabled={busy} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className="w-[178px]" />
        </label>
        <label className="space-y-1.5 text-[12px] font-medium">
          <span className="block">To</span>
          <Input type="date" value={range.to} min={range.from} disabled={busy} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} className="w-[178px]" />
        </label>
        {presets.map((p) => (
          <Button key={p.label} type="button" variant="outline" disabled={busy} onClick={() => setRange(p.range)}>
            {p.label}
          </Button>
        ))}
        <Button type="button" disabled={busy || !validRange} onClick={() => void generate()}>
          {busy ? "Writing the report…" : draft?.rows.length ? "Make again" : "Make report"}
        </Button>
      </div>
      <p className="!mt-3 text-[12px] text-muted-foreground">
        For a Nepali month, pick its first and last day. Making a report sends the task titles and descriptions to the AI service Taskquay uses.
      </p>

      {busy ? (
        <div className="space-y-3" aria-label="Writing the report">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : !draft ? null : draft.rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-[14px] font-medium">No finished or active tasks for {draft.person} in this period</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Try other dates, or check that tasks were marked Done.</p>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{draft.stats.completed}</span> tasks completed across{" "}
            <span className="font-medium text-foreground">{draft.stats.projects}</span>{" "}
            {draft.stats.projects === 1 ? "project" : "projects"}
            {draft.stats.withDueDate > 0 && `, ${draft.stats.onTime} of ${draft.stats.withDueDate} with a due date on time`}
            {draft.stats.inProgress > 0 && `, ${draft.stats.inProgress} still in progress`}.
          </p>
          <p role="note" className="text-[13px]">
            {draft.ai
              ? "AI wrote this from the task list. Check every line before you send it, especially Before and After."
              : "The AI service wasn't available, so this is a plain list of completed tasks. Fill in the empty columns yourself, or try again later."}
            {draft.notCovered > 0 && ` ${draft.notCovered} completed ${draft.notCovered === 1 ? "task isn't" : "tasks aren't"} mentioned below.`}
          </p>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="min-w-[260px] flex-1 space-y-1.5 text-[12px] font-medium">
              <span className="block">Report title</span>
              <Input value={draft.title} maxLength={160} onChange={(e) => save({ ...draft, title: e.target.value })} className="max-w-[560px]" />
            </label>
            <Button type="button" disabled={exporting} onClick={() => void exportExcel()}>
              {exporting ? "Exporting…" : "Export to Excel"}
            </Button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[1180px] table-fixed border-collapse text-left">
              <colgroup>
                <col className="w-[52px]" />
                {REPORT_COLUMNS.map((c) => (
                  <col key={c.key} style={{ width: `${c.width}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr className="bg-[#F3F4F7] text-[12.5px] font-semibold dark:bg-white/[0.05]">
                  <th scope="col" className="px-3 py-2.5 text-center">S.N</th>
                  {REPORT_COLUMNS.map((c) => (
                    <th key={c.key} scope="col" className="border-l border-border px-3 py-2.5">{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {draft.rows.map((row, i) => (
                  <tr key={i} className="border-t border-border align-top">
                    <td className="px-1 py-2.5 text-center text-[13px] font-semibold">
                      {i + 1}
                      <button
                        type="button"
                        aria-label={`Remove row ${i + 1}`}
                        title="Remove row"
                        onClick={() => save({ ...draft, rows: draft.rows.filter((_, j) => j !== i) })}
                        className="mx-auto mt-1 block h-7 w-7 rounded-full text-[16px] font-normal leading-none text-muted-foreground hover:bg-[#F3F4F7] hover:text-foreground dark:hover:bg-white/[0.08]"
                      >
                        ×
                      </button>
                    </td>
                    {REPORT_COLUMNS.map((c) => (
                      <td key={c.key} className="h-px border-l border-border p-0">
                        <Cell
                          label={`${c.label} Row ${i + 1}`}
                          value={row[c.key]}
                          onChange={(v) => setRow(i, c.key, v)}
                          className={c.key === "impact" ? "font-medium" : c.key === "evidence" ? "break-all text-[12px]" : undefined}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-border align-top">
                  <th scope="row" colSpan={2} className="bg-[#F3F4F7] px-3 py-2.5 text-[12.5px] font-semibold dark:bg-white/[0.05]">{WHY_LABEL}</th>
                  <td colSpan={5} className="h-px border-l border-border p-0">
                    <Cell label={WHY_LABEL} value={draft.why} onChange={(v) => save({ ...draft, why: v })} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <Button type="button" variant="outline" disabled={draft.rows.length >= 30} onClick={() => save({ ...draft, rows: [...draft.rows, EMPTY_ROW] })}>
            Add a row
          </Button>
        </>
      )}
    </div>
  );
}
