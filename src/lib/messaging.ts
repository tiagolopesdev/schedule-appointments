import { createHash, randomInt } from "crypto";

// Envio de mensagens (código de verificação, lembretes) desacoplado do resto do sistema.
// Em desenvolvimento usa o provedor "console", que só escreve no terminal.
// Para o piloto, crie um provedor real (WhatsApp/SMS) implementando MessagingProvider
// e selecione via MESSAGING_PROVIDER no .env.

export interface MessagingProvider {
  name: string;
  sendText(toPhoneDigits: string, text: string): Promise<void>;
}

const consoleProvider: MessagingProvider = {
  name: "console",
  async sendText(to, text) {
    console.log(`[mensagem → ${to}] ${text}`);
  },
};

const providers: Record<string, MessagingProvider> = {
  console: consoleProvider,
  // whatsapp: createWhatsAppProvider(...), sms: createSmsProvider(...)
};

export function getMessagingProvider(): MessagingProvider {
  const key = process.env.MESSAGING_PROVIDER || "console";
  const p = providers[key];
  if (!p) throw new Error(`Provedor de mensagens desconhecido: ${key}`);
  return p;
}

// ---------- Código de verificação (OTP) — usado no fluxo do cliente
export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(code: string, phone: string): string {
  return createHash("sha256").update(`${phone}:${code}:${process.env.AUTH_SECRET ?? "dev"}`).digest("hex");
}
