import { connectDB } from "@/shared/lib/db";
import { requireSession } from "@/modules/admin/auth/session";

export async function authed() {
  const session = await requireSession();
  await connectDB();
  return session;
}

export function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}

export function int(fd: FormData, key: string, fallback = 0): number {
  const n = Number.parseInt(str(fd, key), 10);
  return Number.isFinite(n) ? n : fallback;
}

export function bool(fd: FormData, key: string): boolean {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
}
