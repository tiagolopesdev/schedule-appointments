// Vários serviços num mesmo agendamento (funções puras, testadas em selection.test.ts).
//
// Regras:
// - Até MAX_SERVICES_PER_BOOKING serviços, sem repetir.
// - Feitos em sequência, pela MESMA profissional (só quem faz todos aparece).
// - Duração = soma das durações. O "intervalo após" (limpeza/preparo) entra uma vez,
//   no fim, usando o maior entre os serviços escolhidos.
// - Preço = soma dos preços.

export const MAX_SERVICES_PER_BOOKING = 3;

export type SelectableService = {
  _id: string;
  name: string;
  durationMin: number;
  priceCents: number;
  bufferMin?: number;
  professionalIds: string[];
};

export type AppointmentItem = { serviceId: string; name: string; durationMin: number; priceCents: number };

export type CombinedSelection = {
  serviceIds: string[];
  name: string; // "Design de sobrancelha + Depilação de buço"
  durationMin: number;
  bufferMin: number;
  priceCents: number;
  professionalIds: string[]; // quem faz TODOS os serviços
  items: AppointmentItem[];
};

const OBJECT_ID = /^[a-f0-9]{24}$/i;

/** "id1,id2" (da URL ou do formulário) → lista válida, sem repetição, no máximo 3. Null se inválida. */
export function parseServiceIds(raw: string | string[] | undefined | null): string[] | null {
  const text = Array.isArray(raw) ? raw.join(",") : raw ?? "";
  const ids = text.split(",").map((s) => s.trim()).filter(Boolean);
  if (ids.length === 0 || ids.length > MAX_SERVICES_PER_BOOKING) return null;
  if (!ids.every((id) => OBJECT_ID.test(id))) return null;
  if (new Set(ids).size !== ids.length) return null;
  return ids;
}

export function commonProfessionals(services: Pick<SelectableService, "professionalIds">[]): string[] {
  if (services.length === 0) return [];
  return services.reduce<string[]>(
    (acc, s) => acc.filter((id) => s.professionalIds.includes(id)),
    [...services[0].professionalIds],
  );
}

/** Combina os serviços na ordem escolhida. Null se a lista for vazia ou passar do máximo. */
export function combineServices(services: SelectableService[]): CombinedSelection | null {
  if (services.length === 0 || services.length > MAX_SERVICES_PER_BOOKING) return null;
  return {
    serviceIds: services.map((s) => s._id),
    name: services.map((s) => s.name).join(" + "),
    durationMin: services.reduce((t, s) => t + s.durationMin, 0),
    bufferMin: Math.max(0, ...services.map((s) => s.bufferMin ?? 0)),
    priceCents: services.reduce((t, s) => t + s.priceCents, 0),
    professionalIds: commonProfessionals(services),
    items: services.map((s) => ({ serviceId: s._id, name: s.name, durationMin: s.durationMin, priceCents: s.priceCents })),
  };
}

/**
 * Na tela de escolha: um serviço pode ser adicionado se ainda cabe no máximo
 * e se existe ao menos uma profissional que faria tudo junto.
 */
export function canAddService(selected: Pick<SelectableService, "professionalIds">[], candidate: Pick<SelectableService, "professionalIds">): boolean {
  if (selected.length >= MAX_SERVICES_PER_BOOKING) return false;
  return commonProfessionals([...selected, candidate]).length > 0;
}
