import { SignJWT, jwtVerify, type JWTPayload } from "jose";

// Assinatura de tokens (JWT HS256) com o AUTH_SECRET. Genérico: usado pelo login do
// admin e pelo "lembrar aparelho" do cliente. Sem next/headers, roda também no proxy.

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET não definido.");
    return new TextEncoder().encode("dev-secret-troque-isto-no-env-local");
  }
  return new TextEncoder().encode(s);
}

export async function signToken(payload: JWTPayload, expiresIn: string): Promise<string> {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(expiresIn).sign(secret());
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload;
  } catch {
    return null;
  }
}
