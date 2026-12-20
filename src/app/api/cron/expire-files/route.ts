import { unlink } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { EXPIRY_MIN_BYTES, expiryStart, fileExpiresAt } from "@/lib/chat/file-expiry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHAT_DIR = path.resolve(process.cwd(), "uploads", "chat");

/**
 * Deletes expired chat files (see lib/chat/file-expiry). Only lists them
 * unless called with ?run=1, and always needs CRON_SECRET.
 */
export async function POST(request: NextRequest) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!expiryStart()) {
    return NextResponse.json({ ok: true, enabled: false, note: "Set UPLOAD_EXPIRY_START to turn this on." });
  }

  const run = request.nextUrl.searchParams.get("run") === "1";
  const now = Date.now();
  const large = await prisma.chatAttachment.findMany({
    where: {
      fileSize: { gt: EXPIRY_MIN_BYTES },
      storagePath: { not: "" },
      OR: [{ messageId: null }, { message: { pinnedAt: null } }],
    },
    select: { id: true, fileName: true, fileSize: true, storagePath: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const due = large.filter((f) => fileExpiresAt(f, false)!.getTime() <= now);

  let deleted = 0;
  let freedBytes = 0;
  const failed: string[] = [];
  if (run) {
    for (const file of due) {
      const full = path.resolve(process.cwd(), file.storagePath);
      // Never touch anything outside the chat upload folder.
      if (!full.startsWith(CHAT_DIR + path.sep)) {
        failed.push(file.id);
        continue;
      }
      try {
        await unlink(full);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
          failed.push(file.id);
          continue;
        }
      }
      await prisma.chatAttachment.update({ where: { id: file.id }, data: { storagePath: "" } });
      deleted += 1;
      freedBytes += file.fileSize;
    }
  }

  return NextResponse.json({
    ok: failed.length === 0,
    enabled: true,
    dryRun: !run,
    largeFiles: large.length,
    due: due.map((f) => ({ id: f.id, fileName: f.fileName, fileSize: f.fileSize, uploadedAt: f.createdAt })),
    deleted,
    freedBytes,
    failed,
  });
}
