// Formatos "planos" (serializáveis) que circulam entre servidor e componentes.

export type RulesT = {
  slotIntervalMin: number;
  breakStart: string | null;
  breakEnd: string | null;
  minAdvanceHours: number;
  maxDaysAhead: number;
  requirePhoneVerification: boolean;
  maxFutureBookingsPerCustomer: number;
  maxBookingsPerDay: number;
  holdMinutes: number;
  autoBlockAfterNoShows: number;
};

export type BusinessT = {
  _id: string;
  name: string;
  slug: string;
  category: string;
  address: string;
  phone: string;
  timezone: string;
  rules: RulesT;
};

export type WeeklyT = { weekday: number; enabled: boolean; start: string; end: string };

export type ProfessionalT = {
  _id: string;
  businessId: string;
  userId: string | null;
  name: string;
  phone: string;
  color: string;
  active: boolean;
  weekly: WeeklyT[];
};

export type ServiceT = {
  _id: string;
  name: string;
  description: string;
  durationMin: number;
  priceCents: number;
  bufferMin: number;
  category: string;
  visible: boolean;
  professionalIds: string[];
};

export type OverrideT = {
  _id: string;
  professionalId: string;
  date: string;
  closed: boolean;
  start: string | null;
  end: string | null;
  blocked: string[];
};

export type CustomerT = {
  _id: string;
  name: string;
  phone: string;
  phoneVerifiedAt: string | null;
  blocked: boolean;
  blockedReason: string;
  noShows: number;
  notes: string;
  createdAt: string;
};

export type AppointmentStatus = "hold" | "confirmed" | "completed" | "cancelled" | "no_show";

export type AppointmentT = {
  _id: string;
  professionalId: string;
  serviceId: string;
  customerId: string;
  serviceName: string;
  items?: { serviceId: string; name: string; durationMin: number; priceCents: number }[];
  date: string;
  start: number;
  end: number;
  bufferMin: number;
  priceCents: number;
  status: AppointmentStatus;
  holdExpiresAt: string | null;
  source: "admin" | "online";
  notes: string;
  manageToken?: string | null;
};
