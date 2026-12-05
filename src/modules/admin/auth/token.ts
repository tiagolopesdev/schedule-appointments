import { signToken, verifyToken } from "@/shared/lib/jwt";

// Separado de session.ts para poder ser usado no proxy.ts (sem next/headers).

export type Session = { userId: string; businessId: string; name: string };

export async function signSession(s: Session): Promise<string> {
  return signToken({ ...s, kind: "admin" }, "30d");
}

export async function verifySession(token: string): Promise<Session | null> {
  const payload = await verifyToken(token);
  if (!payload || typeof payload.userId !== "string" || typeof payload.businessId !== "string") return null;
  return { userId: payload.userId, businessId: payload.businessId, name: String(payload.name ?? "") };
}
