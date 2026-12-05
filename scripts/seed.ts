/**
 * Dados de demonstração.
 *   npm run seed
 *
 * Cria (ou recria) dois negócios:
 *  - Studio Bella (estética): Ana Ribeiro (dona, também atende) + Júlia Costa
 *      login: ana@studiobella.com / senha12345
 *  - Barbearia Navalha: Rafael (dono, atende sozinho)
 *      login: rafael@navalha.com / senha12345
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "@/shared/lib/db";
import { Appointment, Business, Customer, DayOverride, Professional, Service, User } from "@/domain/models";
import { defaultWeekly } from "@/domain/business/defaults";
import { addDays, todayISO, toMin } from "@/shared/utils/dates";

const PASSWORD = "senha12345";

async function wipe(slug: string) {
  const b = await Business.findOne({ slug });
  if (!b) return;
  const q = { businessId: b._id };
  await Promise.all([
    User.deleteMany(q), Professional.deleteMany(q), Service.deleteMany(q),
    DayOverride.deleteMany(q), Customer.deleteMany(q), Appointment.deleteMany(q),
  ]);
  await Business.deleteOne({ _id: b._id });
}

type Svc = { name: string; durationMin: number; price: number; category: string; pros: number[]; visible?: boolean; bufferMin?: number };

async function createBusiness(opts: {
  name: string; slug: string; category: string; address: string;
  owner: { name: string; email: string; phone: string };
  others: { name: string; phone: string; color: string }[];
  services: Svc[];
  customers: [string, string][];
}) {
  await wipe(opts.slug);
  const business = await Business.create({ name: opts.name, slug: opts.slug, category: opts.category, address: opts.address });
  const user = await User.create({
    businessId: business._id, name: opts.owner.name, email: opts.owner.email,
    passwordHash: await bcrypt.hash(PASSWORD, 10),
  });
  const pros = [
    await Professional.create({ businessId: business._id, userId: user._id, name: opts.owner.name, phone: opts.owner.phone, color: "#2F5D50", weekly: defaultWeekly() }),
  ];
  for (const o of opts.others) {
    const weekly = defaultWeekly().map((w) => (w.weekday === 1 ? { ...w, enabled: true } : w.weekday === 6 ? { ...w, enabled: false } : w));
    pros.push(await Professional.create({ businessId: business._id, name: o.name, phone: o.phone, color: o.color, weekly }));
  }
  const services = [];
  for (const s of opts.services) {
    services.push(await Service.create({
      businessId: business._id, name: s.name, durationMin: s.durationMin, priceCents: s.price * 100,
      category: s.category, visible: s.visible ?? true, bufferMin: s.bufferMin ?? 0,
      professionalIds: s.pros.map((i) => pros[i]._id),
    }));
  }
  const customers = [];
  for (const [name, phone] of opts.customers) {
    customers.push(await Customer.create({ businessId: business._id, name, phone, phoneVerifiedAt: new Date() }));
  }
  return { business, pros, services, customers };
}

async function addAppointments(ctx: Awaited<ReturnType<typeof createBusiness>>) {
  const today = todayISO();
  const busy = new Map<string, [number, number][]>();
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  let n = 0;

  for (let offset = -10; offset <= 14; offset++) {
    const date = addDays(today, offset);
    const weekday = new Date(`${date}T12:00:00`).getDay();
    for (const pro of ctx.pros) {
      const w = (pro.weekly as { weekday: number; enabled: boolean; start: string; end: string }[]).find((x) => x.weekday === weekday);
      if (!w?.enabled) continue;
      const proServices = ctx.services.filter((s) => s.visible && s.professionalIds.some((id: mongoose.Types.ObjectId) => id.equals(pro._id)));
      if (!proServices.length) continue;
      const key = `${pro._id}-${date}`;
      const taken = busy.get(key) ?? [];
      const target = offset === 3 || offset === 10 ? 12 : Math.floor(rnd() * 5) + 2; // alguns dias quase lotados
      for (let t = toMin(w.start); t < toMin(w.end) && taken.length < target; t += 30) {
        if (t >= toMin("12:00") && t < toMin("13:00")) continue;
        if (rnd() < 0.35 && !(offset === 3 || offset === 10)) continue;
        const s = proServices[Math.floor(rnd() * proServices.length)];
        const end = t + s.durationMin;
        if (end > toMin(w.end) || (t < toMin("13:00") && end > toMin("12:00"))) continue;
        if (taken.some(([a, b]) => t < b && end > a)) continue;
        taken.push([t, end + (s.bufferMin ?? 0)]);
        const status = offset < 0 ? (rnd() < 0.12 ? "no_show" : rnd() < 0.1 ? "cancelled" : "completed") : "confirmed";
        const customer = ctx.customers[Math.floor(rnd() * ctx.customers.length)];
        await Appointment.create({
          businessId: ctx.business._id, professionalId: pro._id, serviceId: s._id, customerId: customer._id,
          serviceName: s.name, items: [{ serviceId: s._id, name: s.name, durationMin: s.durationMin, priceCents: s.priceCents }],
          date, start: t, end, bufferMin: s.bufferMin ?? 0, priceCents: s.priceCents,
          status, source: rnd() < 0.7 ? "online" : "admin",
        });
        if (status === "no_show") await Customer.updateOne({ _id: customer._id }, { $inc: { noShows: 1 } });
        n++;
      }
      busy.set(key, taken);
    }
  }
  // Uma folga e um horário bloqueado para demonstrar exceções
  await DayOverride.create({ businessId: ctx.business._id, professionalId: ctx.pros[0]._id, date: addDays(today, 5), closed: true });
  await DayOverride.create({ businessId: ctx.business._id, professionalId: ctx.pros[0]._id, date: addDays(today, 1), blocked: ["17:00", "17:30"] });
  return n;
}

async function main() {
  await connectDB();

  const bella = await createBusiness({
    name: "Studio Bella", slug: "studio-bella", category: "estetica", address: "Av. Brasil, 450 · Centro",
    owner: { name: "Ana Ribeiro", email: "ana@studiobella.com", phone: "11987650001" },
    others: [{ name: "Júlia Costa", phone: "11987650002", color: "#B5527A" }],
    services: [
      { name: "Design de sobrancelha", durationMin: 40, price: 50, category: "Sobrancelha", pros: [0] },
      { name: "Cílios fio a fio", durationMin: 90, price: 150, category: "Cílios", pros: [0], bufferMin: 10 },
      { name: "Limpeza de pele", durationMin: 60, price: 120, category: "Pele", pros: [1], bufferMin: 10 },
      { name: "Depilação de buço", durationMin: 15, price: 25, category: "Depilação", pros: [0, 1] },
      { name: "Micropigmentação", durationMin: 120, price: 450, category: "Sobrancelha", pros: [0], visible: false },
    ],
    customers: [
      ["Carla Mendes", "11991110001"], ["Patrícia Souza", "11991110002"], ["Fernanda Lima", "11991110003"],
      ["Beatriz Alves", "11991110004"], ["Juliana Rocha", "11991110005"], ["Camila Nunes", "11991110006"],
      ["Larissa Prado", "11991110007"], ["Renata Dias", "11991110008"],
    ],
  });
  const n1 = await addAppointments(bella);

  const navalha = await createBusiness({
    name: "Barbearia Navalha", slug: "barbearia-navalha", category: "barbearia", address: "Rua das Palmeiras, 120 · Centro",
    owner: { name: "Rafael Martins", email: "rafael@navalha.com", phone: "11987650010" },
    others: [],
    services: [
      { name: "Corte masculino", durationMin: 40, price: 45, category: "Cabelo", pros: [0] },
      { name: "Barba completa", durationMin: 30, price: 35, category: "Barba", pros: [0] },
      { name: "Corte + Barba", durationMin: 60, price: 70, category: "Combo", pros: [0] },
      { name: "Sobrancelha", durationMin: 15, price: 20, category: "Estética", pros: [0] },
      { name: "Pigmentação", durationMin: 45, price: 60, category: "Estética", pros: [0], visible: false },
    ],
    customers: [
      ["João Silva", "11992220001"], ["Marcos Lima", "11992220002"], ["Pedro Almeida", "11992220003"],
      ["Lucas Moreira", "11992220004"], ["Gabriel Santos", "11992220005"], ["Thiago Reis", "11992220006"],
    ],
  });
  const n2 = await addAppointments(navalha);

  console.log(`✔ Studio Bella: ${n1} agendamentos  → ana@studiobella.com / ${PASSWORD}`);
  console.log(`✔ Barbearia Navalha: ${n2} agendamentos → rafael@navalha.com / ${PASSWORD}`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
