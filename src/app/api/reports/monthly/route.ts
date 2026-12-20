import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAccessibleProjectIds, getCurrentUser } from "@/lib/permissions";
import { rateLimit } from "@/lib/mobile/rate-limit";
import { buildMonthlyReport, monthOverview } from "@/lib/reports/monthly";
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

type Allowed = { person: { id: string; name: string }; from: Date; to: Date; projectIds: string[] | null };

/** Checks the period, and that this user may see this person's work. */
async function allow(input: unknown): Promise<{ error: NextResponse } | { ok: Allowed; userId: string }> {
  const fail = (error: string, status: number) => ({ error: NextResponse.json({ error }, { status }) });
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("Choose a person and dates.", 400);
  const from = new Date(parsed.data.from);
  const to = new Date(parsed.data.to);
  const days = (to.getTime() - from.getTime()) / 86_400_000;
  if (days <= 0 || days > MAX_DAYS) return fail("Choose a period of up to 3 months.", 400);
  const person = (await reportPeople(user)).find((p) => p.id === parsed.data.userId);
  if (!person) return fail("You can't open this person's report.", 403);
  // Your own report covers all your work; someone else's only projects you can open.
  const projectIds = person.id === user.id ? null : await getAccessibleProjectIds(user);
  return { ok: { person, from, to, projectIds }, userId: user.id };
}

/** The finished tasks behind a report. No AI involved. */
export async function GET(request: NextRequest) {
  const access = await allow(Object.fromEntries(request.nextUrl.searchParams));
  if ("error" in access) return access.error;
  const { person, from, to, projectIds } = access.ok;
  return NextResponse.json({ data: await monthOverview(person.id, from, to, projectIds) });
}

/** Drafts one person's work report for a period. */
export async function POST(request: NextRequest) {
  const access = await allow(await request.json().catch(() => null));
  if ("error" in access) return access.error;
  const { person, from, to, projectIds } = access.ok;

  const limit = rateLimit(`monthly-report:${access.userId}`, 15, 60 * 60_000);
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
      projectIds,
      baseUrl: (process.env.AUTH_URL || "https://taskquay.com").replace(/\/+$/, ""),
    });
    return NextResponse.json({ data: report });
  } catch (err) {
    console.error("Monthly report error:", err);
    return NextResponse.json({ error: "Couldn't write the report. Try again." }, { status: 500 });
  }
}
