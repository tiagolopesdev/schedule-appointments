import mongoose, { Schema, model, models, type Model } from "mongoose";

const { ObjectId } = Schema.Types;

// ---------- Negócio (tenant da plataforma)
const RulesSchema = new Schema(
  {
    slotIntervalMin: { type: Number, default: 30 },
    breakStart: { type: String, default: "12:00" },
    breakEnd: { type: String, default: "13:00" },
    minAdvanceHours: { type: Number, default: 2 },
    maxDaysAhead: { type: Number, default: 60 },
    // Segurança anti-abuso (usadas no agendamento online do cliente)
    requirePhoneVerification: { type: Boolean, default: true },
    maxFutureBookingsPerCustomer: { type: Number, default: 2 },
    maxBookingsPerDay: { type: Number, default: 1 },
    holdMinutes: { type: Number, default: 10 },
    autoBlockAfterNoShows: { type: Number, default: 3 },
  },
  { _id: false },
);

const BusinessSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, default: "outro" },
    address: { type: String, default: "" },
    phone: { type: String, default: "" },
    timezone: { type: String, default: "America/Sao_Paulo" },
    rules: { type: RulesSchema, default: () => ({}) },
  },
  { timestamps: true },
);

// ---------- Usuário do painel (no piloto: só o dono/dona)
const UserSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["owner"], default: "owner" },
  },
  { timestamps: true },
);

// ---------- Profissional (tem agenda própria)
const WeeklySchema = new Schema(
  {
    weekday: { type: Number, min: 0, max: 6, required: true },
    enabled: { type: Boolean, default: false },
    start: { type: String, default: "09:00" },
    end: { type: String, default: "18:00" },
  },
  { _id: false },
);

const ProfessionalSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true, index: true },
    userId: { type: ObjectId, ref: "User", default: null }, // preenchido quando é a dona/dono que também atende
    name: { type: String, required: true },
    phone: { type: String, default: "" },
    color: { type: String, default: "#2F5D50" },
    active: { type: Boolean, default: true }, // "Atende clientes"
    weekly: { type: [WeeklySchema], default: [] },
  },
  { timestamps: true },
);

// ---------- Serviço
const ServiceSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    durationMin: { type: Number, required: true },
    priceCents: { type: Number, default: 0 },
    bufferMin: { type: Number, default: 0 }, // "intervalo após" (limpeza/preparo)
    category: { type: String, default: "" },
    visible: { type: Boolean, default: true },
    professionalIds: [{ type: ObjectId, ref: "Professional" }], // "quem realiza"
  },
  { timestamps: true },
);

// ---------- Exceção de um dia na agenda de um profissional
const DayOverrideSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true },
    professionalId: { type: ObjectId, ref: "Professional", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    closed: { type: Boolean, default: false },
    start: { type: String, default: null }, // horário especial do dia
    end: { type: String, default: null },
    blocked: { type: [String], default: [] }, // blocos HH:mm bloqueados
  },
  { timestamps: true },
);
DayOverrideSchema.index({ professionalId: 1, date: 1 }, { unique: true });

// ---------- Cliente (identificado pelo telefone)
const CustomerSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true }, // só dígitos, com DDD
    phoneVerifiedAt: { type: Date, default: null },
    blocked: { type: Boolean, default: false },
    blockedReason: { type: String, default: "" },
    noShows: { type: Number, default: 0 },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);
CustomerSchema.index({ businessId: 1, phone: 1 }, { unique: true });

// ---------- Agendamento
const AppointmentSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true },
    professionalId: { type: ObjectId, ref: "Professional", required: true },
    serviceId: { type: ObjectId, ref: "Service", required: true }, // primeiro serviço (compatibilidade)
    customerId: { type: ObjectId, ref: "Customer", required: true },
    serviceName: { type: String, required: true }, // cópia para o histórico ("A + B" quando há vários)
    // Serviços deste agendamento, na ordem em que são feitos (até 3). Vazio em agendamentos antigos.
    items: {
      type: [
        new Schema(
          {
            serviceId: { type: ObjectId, ref: "Service", required: true },
            name: { type: String, required: true },
            durationMin: { type: Number, required: true },
            priceCents: { type: Number, default: 0 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    date: { type: String, required: true },
    start: { type: Number, required: true }, // minutos desde 00:00
    end: { type: Number, required: true },
    bufferMin: { type: Number, default: 0 },
    priceCents: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["hold", "confirmed", "completed", "cancelled", "no_show"],
      default: "confirmed",
    },
    holdExpiresAt: { type: Date, default: null },
    source: { type: String, enum: ["admin", "online"], default: "admin" },
    notes: { type: String, default: "" },
    // Token secreto do link que o cliente recebe para ver/cancelar o agendamento
    manageToken: { type: String, default: null, index: true },
  },
  { timestamps: true },
);
AppointmentSchema.index({ businessId: 1, date: 1 });
AppointmentSchema.index({ professionalId: 1, date: 1 });
AppointmentSchema.index({ customerId: 1, date: -1 });

// ---------- Código de verificação (OTP) do telefone no agendamento online
const OtpCodeSchema = new Schema(
  {
    businessId: { type: ObjectId, ref: "Business", required: true },
    appointmentId: { type: ObjectId, ref: "Appointment", required: true, index: true },
    phone: { type: String, required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true },
);
OtpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 }); // some 1 dia depois de expirar

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getModel(name: string, schema: Schema): Model<any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (models[name] as Model<any>) || model(name, schema);
}

export const Business = getModel("Business", BusinessSchema);
export const User = getModel("User", UserSchema);
export const Professional = getModel("Professional", ProfessionalSchema);
export const Service = getModel("Service", ServiceSchema);
export const DayOverride = getModel("DayOverride", DayOverrideSchema);
export const Customer = getModel("Customer", CustomerSchema);
export const Appointment = getModel("Appointment", AppointmentSchema);
export const OtpCode = getModel("OtpCode", OtpCodeSchema);

export const isObjectId = (v: unknown): v is string =>
  typeof v === "string" && mongoose.isValidObjectId(v);
