import mongoose from "mongoose";

const g = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };

/** Conexão única reaproveitada entre requisições (importante em dev e na Vercel). */
export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI não definido. Copie .env.example para .env.local e preencha.");
  }
  if (!g._mongoose) {
    g._mongoose = mongoose.connect(uri, { dbName: process.env.MONGODB_DB || "agendamento" });
  }
  try {
    return await g._mongoose;
  } catch (err) {
    g._mongoose = undefined;
    throw err;
  }
}
