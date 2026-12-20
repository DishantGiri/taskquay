import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAccessibleProjectIds, getCurrentUser } from "@/lib/permissions";
import { rateLimit } from "@/lib/mobile/rate-limit";
import { buildMonthlyReport } from "@/lib/reports/monthly";
import { reportPeople } from "@/lib/reports/people";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_DAYS = 93;
const schema = z.object({
  userId: z.string().min(1).max(64),
  from: z.string().datetime(),
  to: z.string().datetime(),
});

/** Drafts one person's work report for a period. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a person and dates." }, { status: 400 });
  const from = new Date(parsed.data.from);
  const to = new Date(parsed.data.to);
  const days = (to.getTime() - from.getTime()) / 86_400_000;
  if (days <= 0 || days > MAX_DAYS) {
    return NextResponse.json({ error: "Choose a period of up to 3 months." }, { status: 400 });
  }

  const person = (await reportPeople(user)).find((p) => p.id === parsed.data.userId);
  if (!person) return NextResponse.json({ error: "You can't open this person's report." }, { status: 403 });

  const limit = rateLimit(`monthly-report:${user.id}`, 15, 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many reports. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} min.` },
      { status: 429 }
    );
  }

  try {
    const report = await buildMonthlyReport({
      userId: person.id,
      person: person.name,
      from,
      to,
      // Your own report covers all your work; someone else's only projects you can open.
      projectIds: person.id === user.id ? null : await getAccessibleProjectIds(user),
      baseUrl: (process.env.AUTH_URL || "https://taskquay.com").replace(/\/+$/, ""),
    });
    return NextResponse.json({ data: report });
  } catch (err) {
    console.error("Monthly report error:", err);
    return NextResponse.json({ error: "Couldn't make the report. Try again." }, { status: 500 });
  }
}
