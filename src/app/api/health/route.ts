import { NextResponse } from "next/server";
import { connectDB } from "@/shared/lib/db";

// Diagnóstico de configuração. Não mostra valores, só se existem e se o banco responde.
// Abra /api/health no navegador depois do deploy.
export async function GET() {
  const env = {
    MONGODB_URI: Boolean(process.env.MONGODB_URI),
    MONGODB_DB: process.env.MONGODB_DB || "(padrão: agendamento)",
    AUTH_SECRET: Boolean(process.env.AUTH_SECRET),
    MESSAGING_PROVIDER: process.env.MESSAGING_PROVIDER || "(padrão: console)",
  };

  let database: string;
  let hint: string | undefined;
  try {
    const m = await connectDB();
    await m.connection.db?.admin().ping();
    const users = await m.connection.db?.collection("users").countDocuments();
    database = "ok";
    if (!users) hint = "Banco conectado, mas sem usuários. Rode `npm run seed` apontando para este banco ou cadastre em /admin/cadastro.";
  } catch (err) {
    const e = err as { name?: string; code?: number; message?: string };
    const msg = e.message ?? "";
    database = `erro: ${e.name ?? "Error"}${e.code ? ` (code ${e.code})` : ""}`;
    if (!env.MONGODB_URI) hint = "MONGODB_URI não está definida nas variáveis de ambiente.";
    else if (/auth|authentication/i.test(msg)) hint = "Usuário ou senha do banco incorretos na MONGODB_URI (caracteres especiais na senha precisam ser codificados, ex.: @ → %40).";
    else if (/ServerSelection|timed out|whitelist|IP/i.test(`${e.name} ${msg}`)) hint = "Não alcançou o cluster: confira o IP Access List no Atlas (0.0.0.0/0) e se o cluster está ativo.";
    else if (/querySrv|ENOTFOUND|EBADNAME/i.test(msg)) hint = "Endereço do cluster inválido na MONGODB_URI.";
  }
  if (!env.AUTH_SECRET) hint = (hint ? hint + " " : "") + "AUTH_SECRET não está definido: o login falha em produção sem ele.";

  return NextResponse.json({ env, database, hint: hint ?? "Tudo certo." }, { headers: { "Cache-Control": "no-store" } });
}
