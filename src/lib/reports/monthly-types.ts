/** One row of the monthly work report. Every field is plain text, one point per line. */
export interface MonthlyReportRow {
  did: string;
  improved: string;
  before: string;
  after: string;
  impact: string;
  evidence: string;
}

export interface MonthlyReport {
  person: string;
  rows: MonthlyReportRow[];
  why: string;
  stats: { completed: number; onTime: number; withDueDate: number; inProgress: number; projects: number };
  /** False when no AI was available and rows are a plain list of tasks. */
  ai: boolean;
  /** Finished tasks the AI left out of every row. */
  notCovered: number;
}

/** The month's real work, loaded before any report is written. */
export interface MonthOverview {
  done: { id: string; title: string; project: string; completedAt: string }[];
  inProgress: number;
  /** When they last finished something, if this period is empty. */
  lastFinishedAt: string | null;
}

export const REPORT_COLUMNS: { key: keyof MonthlyReportRow; label: string; width: number }[] = [
  { key: "did", label: "What did you do?", width: 46 },
  { key: "improved", label: "What did it improve?", width: 28 },
  { key: "before", label: "Before", width: 36 },
  { key: "after", label: "After", width: 36 },
  { key: "impact", label: "Quantifiable Impact", width: 28 },
  { key: "evidence", label: "Evidence / Link", width: 40 },
];
export const WHY_LABEL = "Why do you deserve a bonus this month?";
