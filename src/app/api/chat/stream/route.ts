import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/permissions";
import { markChatOnline, subscribeUserChat } from "@/lib/notifications/emitter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  // The mobile app signs in with a Bearer token, the website with a cookie.
  const fromApp = /^Bearer\s+/i.test(request.headers.get("authorization") ?? "");
  const encoder = new TextEncoder();
  let close = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // stream already closed
        }
      };

      send(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

      const markGone = markChatOnline(user.id, fromApp);
      const unsubscribe = subscribeUserChat(user.id, (payload) => {
        send(`event: chat\ndata: ${JSON.stringify(payload)}\n\n`);
      });

      const heartbeat = setInterval(() => {
        send(`: ping ${Date.now()}\n\n`);
      }, 25000);

      close = () => {
        clearInterval(heartbeat);
        unsubscribe();
        markGone();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };
      request.signal.addEventListener("abort", close);
      // Gone before we started listening: without this the user would stay
      // "online" until the next restart and get no pushes.
      if (request.signal.aborted) close();
    },
    cancel() {
      close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
