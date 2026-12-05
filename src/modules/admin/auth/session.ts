import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signSession, verifySession, type Session } from "@/modules/admin/auth/token";

export type { Session };

const COOKIE = "session";

export async function createSession(s: Session) {
  const token = await signSession(s);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getSession(): Promise<Session | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  return t ? verifySession(t) : null;
}

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  return s;
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
