import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users, watchlistItems } from "@/db/schema";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "gc_session";
const GUEST_COOKIE = "gc_guest";
const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

function getSecret(): string {
  return process.env.SESSION_SECRET || "gamecharts-cc-editorial-hmac-2026-key";
}

export interface SessionPayload {
  userId: number;
  email: string;
  name: string;
  role: string;
  exp: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSession(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const payload = verifySession(token);
  if (!payload) return null;
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, payload.userId))
    .limit(1);
  return user ?? null;
}

export async function setSessionCookie(user: {
  id: number;
  email: string;
  name: string;
  role: string;
}) {
  const cookieStore = await cookies();
  const token = signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") && !process.env.NEXT_PUBLIC_SITE_URL?.includes("localhost"),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getOwnerKey(createGuestIfMissing = false): Promise<string | null> {
  const user = await getSessionUser();
  if (user) {
    return `user:${user.id}`;
  }
  const cookieStore = await cookies();
  const existingGuest = cookieStore.get(GUEST_COOKIE)?.value;
  if (existingGuest && /^[a-zA-Z0-9-]{8,64}$/.test(existingGuest)) {
    return `guest:${existingGuest}`;
  }
  if (!createGuestIfMissing) {
    return null;
  }
  const newGuestId = crypto.randomUUID();
  cookieStore.set(GUEST_COOKIE, newGuestId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  return `guest:${newGuestId}`;
}

export async function mergeGuestWatchlistToUser(userId: number) {
  const cookieStore = await cookies();
  const guestId = cookieStore.get(GUEST_COOKIE)?.value;
  if (!guestId) return;
  const guestKey = `guest:${guestId}`;
  const userKey = `user:${userId}`;
  const guestRows = await db
    .select()
    .from(watchlistItems)
    .where(eq(watchlistItems.ownerKey, guestKey));
  if (guestRows.length === 0) return;

  for (const row of guestRows) {
    await db
      .insert(watchlistItems)
      .values({
        ownerKey: userKey,
        gameId: row.gameId,
        targetPrice: row.targetPrice,
      })
      .onConflictDoNothing();
  }
  await db.delete(watchlistItems).where(eq(watchlistItems.ownerKey, guestKey));
}
