import type { ServiceT } from "@/domain/types";

/** Ramos de negócio aceitos no cadastro. */
export const CATEGORIES = [
  { value: "barbearia", label: "Barbearia" },
  { value: "estetica", label: "Estética" },
  { value: "salao", label: "Salão de beleza" },
  { value: "outro", label: "Outro" },
];

const BY_SEGMENT: Record<string, string[]> = {
  barbearia: ["Cabelo", "Barba", "Combo", "Estética"],
  estetica: ["Sobrancelha", "Cílios", "Pele", "Depilação"],
  salao: ["Cabelo", "Unhas", "Maquiagem", "Tratamento"],
  outro: ["Atendimento", "Pacote"],
};

/** Sugestões do ramo + categorias já usadas pelo negócio. */
export function categoriesFor(segment: string, services: ServiceT[]): string[] {
  const used = services.map((s) => s.category).filter(Boolean);
  return Array.from(new Set([...(BY_SEGMENT[segment] ?? BY_SEGMENT.outro), ...used]));
}
