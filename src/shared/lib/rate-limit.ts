import { Schema, model, models, type Model } from "mongoose";
import { connectDB } from "./db";

// Limite de tentativas por chave (ex.: "otp:phone:11999990000", "hold:ip:1.2.3.4") numa janela fixa.
// Guardado no Mongo para funcionar com várias instâncias (Vercel). Os registros expiram sozinhos (TTL).

const RateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
RateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RateLimit: Model<{ key: string; count: number; expiresAt: Date }> =
  (models.RateLimit as Model<{ key: string; count: number; expiresAt: Date }>) || model("RateLimit", RateLimitSchema);

/** Conta uma tentativa. Retorna false se a chave passou do limite na janela. */
export async function hit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  await connectDB();
  const now = new Date();
  // Janela expirada: recomeça a contagem
  await RateLimit.deleteOne({ key, expiresAt: { $lte: now } });
  const doc = await RateLimit.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
    { upsert: true, new: true },
  ).catch(async (err: unknown) => {
    // Duas requisições simultâneas criando a mesma chave: tenta de novo uma vez
    if ((err as { code?: number }).code === 11000) {
      return RateLimit.findOneAndUpdate({ key }, { $inc: { count: 1 } }, { new: true });
    }
    throw err;
  });
  return (doc?.count ?? 0) <= limit;
}
