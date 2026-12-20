import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/permissions";
import { reportToXlsx } from "@/lib/reports/xlsx";

export const runtime = "nodejs";

const text = z.string().max(8000);
const schema = z.object({
  title: z.string().trim().min(1).max(160),
  rows: z
    .array(z.object({ did: text, improved: text, before: text, after: text, impact: text, evidence: text }))
    .max(30),
  why: text,
});

/** Turns the edited report into an Excel file. Nothing is stored. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "The report is too long to export." }, { status: 400 });

  const file = reportToXlsx(parsed.data);
  const name = `${parsed.data.title.replace(/[\\/:*?"<>|]+/g, " ").trim()}.xlsx`;
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="report.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
