import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import Redis from "ioredis";

export interface LiveNotificationPayload {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationSyncPayload {
  userId: string;
  unreadCount: number;
  readId?: string;
  markAll?: boolean;
}

export interface TaskRealtimeEvent {
  action: "created" | "updated" | "deleted";
  projectId: string;
  taskId: string;
  parentId?: string | null;
  actorId: string;
  patch?: {
    status?: string;
    position?: number;
    priority?: string;
    progress?: number;
    title?: string;
    assigneeId?: string | null;
    updatedAt?: string;
  };
}

const NOTIF_LIVE_CHANNEL = "taskquay:notif:live";
const NOTIF_SYNC_CHANNEL = "taskquay:notif:sync";
const TASK_EVENT_CHANNEL = "taskquay:task:event";

const globalForEmitter = globalThis as unknown as {
  __lakshyaNotifEmitter?: EventEmitter;
  __lakshyaNotifOriginId?: string;
  __lakshyaNotifPub?: Redis | null;
  __lakshyaNotifSub?: Redis | null;
  __lakshyaNotifSubReady?: boolean;
};

function getEmitter(): EventEmitter {
  if (!globalForEmitter.__lakshyaNotifEmitter) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(500);
    globalForEmitter.__lakshyaNotifEmitter = emitter;
  }
  return globalForEmitter.__lakshyaNotifEmitter;
}

function getOriginId(): string {
  if (!globalForEmitter.__lakshyaNotifOriginId) {
    globalForEmitter.__lakshyaNotifOriginId = crypto.randomUUID();
  }
  return globalForEmitter.__lakshyaNotifOriginId;
}

function getRedisPub(): Redis | null {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;
  if (globalForEmitter.__lakshyaNotifPub !== undefined) {
    return globalForEmitter.__lakshyaNotifPub;
  }
  try {
    const client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy(times) {
        if (times > 2) return null;
        return 500;
      },
    });
    client.on("error", () => {});
    globalForEmitter.__lakshyaNotifPub = client;
    return client;
  } catch {
    globalForEmitter.__lakshyaNotifPub = null;
    return null;
  }
}

function ensureRedisSubscriber(): void {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl || globalForEmitter.__lakshyaNotifSubReady) return;
  globalForEmitter.__lakshyaNotifSubReady = true;

  try {
    const sub = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: null,
      retryStrategy(times) {
        return Math.min(times * 500, 5000);
      },
    });
    sub.on("error", () => {});
    sub.on("message", (channel, raw) => {
      try {
        const envelope = JSON.parse(raw) as {
          originId?: string;
          payload?: unknown;
        };
        if (envelope.originId === getOriginId() || !envelope.payload) return;
        const emitter = getEmitter();
        if (channel === NOTIF_LIVE_CHANNEL) {
          const p = envelope.payload as LiveNotificationPayload;
          if (p.userId) emitter.emit(`user:${p.userId}`, p);
        } else if (channel === NOTIF_SYNC_CHANNEL) {
          const p = envelope.payload as NotificationSyncPayload;
          if (p.userId) emitter.emit(`user-sync:${p.userId}`, p);
        } else if (channel === TASK_EVENT_CHANNEL) {
          const p = envelope.payload as TaskRealtimeEvent;
          if (p.projectId && p.taskId) emitter.emit("task:all", p);
        }
      } catch {
        // ignore malformed pubsub message
      }
    });
    void sub
      .subscribe(NOTIF_LIVE_CHANNEL, NOTIF_SYNC_CHANNEL, TASK_EVENT_CHANNEL)
      .catch(() => {});
    globalForEmitter.__lakshyaNotifSub = sub;
  } catch {
    globalForEmitter.__lakshyaNotifSub = null;
  }
}

function publishToRedis(channel: string, payload: unknown): void {
  const pub = getRedisPub();
  if (!pub) return;
  try {
    const message = JSON.stringify({ originId: getOriginId(), payload });
    void pub.publish(channel, message).catch(() => {});
  } catch {
    // non-blocking
  }
}

export function emitLiveNotification(payload: LiveNotificationPayload): void {
  getEmitter().emit(`user:${payload.userId}`, payload);
  publishToRedis(NOTIF_LIVE_CHANNEL, payload);
}

export function subscribeUserNotifications(
  userId: string,
  handler: (payload: LiveNotificationPayload) => void
): () => void {
  ensureRedisSubscriber();
  const emitter = getEmitter();
  const channel = `user:${userId}`;
  emitter.on(channel, handler);
  return () => {
    emitter.off(channel, handler);
  };
}

export function emitNotificationSync(payload: NotificationSyncPayload): void {
  getEmitter().emit(`user-sync:${payload.userId}`, payload);
  publishToRedis(NOTIF_SYNC_CHANNEL, payload);
}

export function subscribeUserNotificationSync(
  userId: string,
  handler: (payload: NotificationSyncPayload) => void
): () => void {
  ensureRedisSubscriber();
  const emitter = getEmitter();
  const channel = `user-sync:${userId}`;
  emitter.on(channel, handler);
  return () => {
    emitter.off(channel, handler);
  };
}

export function emitTaskRealtimeEvent(event: TaskRealtimeEvent): void {
  getEmitter().emit("task:all", event);
  publishToRedis(TASK_EVENT_CHANNEL, event);
}

export function subscribeTaskRealtimeEvents(
  handler: (event: TaskRealtimeEvent) => void
): () => void {
  ensureRedisSubscriber();
  const emitter = getEmitter();
  emitter.on("task:all", handler);
  return () => {
    emitter.off("task:all", handler);
  };
}

/* ---------------------------------------------------------------------------
 * Chat realtime channel (per-user fan-out, same in-process emitter)
 * ------------------------------------------------------------------------- */

export function emitChatEvent(userIds: string[], payload: unknown): void {
  const emitter = getEmitter();
  for (const userId of new Set(userIds)) {
    emitter.emit(`chat:${userId}`, payload);
  }
}

export function subscribeUserChat(
  userId: string,
  handler: (payload: unknown) => void
): () => void {
  const emitter = getEmitter();
  const channel = `chat:${userId}`;
  emitter.on(channel, handler);
  return () => {
    emitter.off(channel, handler);
  };
}

/* Presence: counts open chat streams per user (per server process). Streams
 * from the mobile app are also counted on their own: a website tab open on a
 * laptop says nothing about a phone whose app is closed. */
const globalForPresence = globalThis as unknown as {
  __lakshyaChatPresence?: Map<string, number>;
  __lakshyaChatAppPresence?: Map<string, number>;
};

function presenceMap(): Map<string, number> {
  return (globalForPresence.__lakshyaChatPresence ??= new Map());
}

function appPresenceMap(): Map<string, number> {
  return (globalForPresence.__lakshyaChatAppPresence ??= new Map());
}

/**
 * Counts one open stream. Returns the matching "gone" call, which is safe to
 * run more than once.
 */
export function markChatOnline(userId: string, fromApp = false): () => void {
  const maps = fromApp ? [presenceMap(), appPresenceMap()] : [presenceMap()];
  for (const map of maps) map.set(userId, (map.get(userId) ?? 0) + 1);
  let gone = false;
  return () => {
    if (gone) return;
    gone = true;
    for (const map of maps) {
      const next = (map.get(userId) ?? 1) - 1;
      if (next <= 0) map.delete(userId);
      else map.set(userId, next);
    }
  };
}

export function getChatOnlineUserIds(): string[] {
  return Array.from(presenceMap().keys());
}

/**
 * Where a push is still needed: the browser when nothing is connected, the
 * phone whenever the mobile app itself isn't open.
 */
export function pushNeeds(userId: string): { web: boolean; app: boolean } {
  return { web: !presenceMap().has(userId), app: !appPresenceMap().has(userId) };
}
