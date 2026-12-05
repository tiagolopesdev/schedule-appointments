// Captcha invisível (Cloudflare Turnstile), opcional.
// Liga quando TURNSTILE_SECRET_KEY e NEXT_PUBLIC_TURNSTILE_SITE_KEY estão no .env.

export const captchaSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

export function isCaptchaEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function verifyCaptcha(token: string | null, ip?: string | null): Promise<boolean> {
  if (!isCaptchaEnabled()) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}
