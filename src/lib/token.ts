import { SignJWT, jwtVerify } from "jose";

// Separado de session.ts para poder ser usado no proxy.ts (sem next/headers).

export type Session = { userId: string; businessId: string; name: string };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET não definido.");
    return new TextEncoder().encode("dev-secret-troque-isto-no-env-local");
  }
  return new TextEncoder().encode(s);
}

export async function signSession(s: Session): Promise<string> {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

export async function verifySession(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.userId !== "string" || typeof payload.businessId !== "string") return null;
    return { userId: payload.userId, businessId: payload.businessId, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}
