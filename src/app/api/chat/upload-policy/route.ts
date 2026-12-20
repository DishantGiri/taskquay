import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/permissions";
import { EXPIRY_DAYS, EXPIRY_MIN_BYTES, expiryStart } from "@/lib/chat/file-expiry";

export const dynamic = "force-dynamic";

/** Lets the web and mobile composers warn before a file that will be deleted later. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    data: { expires: Boolean(expiryStart()), overBytes: EXPIRY_MIN_BYTES, days: EXPIRY_DAYS },
  });
}
