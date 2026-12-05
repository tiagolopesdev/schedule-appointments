export function plain<T>(v: unknown): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "50" | "50,00" | "R$ 1.250,90" -> centavos */
export function parseMoney(v: string): number {
  const clean = v.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(clean);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

/** 11987654321 -> (11) 98765-4321 */
export function formatPhone(d: string): string {
  const x = onlyDigits(d);
  if (x.length === 11) return `(${x.slice(0, 2)}) ${x.slice(2, 7)}-${x.slice(7)}`;
  if (x.length === 10) return `(${x.slice(0, 2)}) ${x.slice(2, 6)}-${x.slice(6)}`;
  return d;
}

export function whatsappLink(phone: string): string {
  return `https://wa.me/55${onlyDigits(phone)}`;
}

export function durationLabel(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export function initials(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}
