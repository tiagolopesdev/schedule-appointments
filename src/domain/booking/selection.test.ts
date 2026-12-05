// Testes da combinação de serviços (sem banco). Rode com: npm test
import { canAddService, combineServices, commonProfessionals, parseServiceIds } from "@/domain/booking/selection";

let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) { fails++; console.log("FAIL", n, JSON.stringify(a), "!=", JSON.stringify(b)); } else console.log("ok", n);
};
const A = "a".repeat(24), B = "b".repeat(24), C = "c".repeat(24), D = "d".repeat(24);
const sobrancelha = { _id: A, name: "Sobrancelha", durationMin: 40, priceCents: 5000, bufferMin: 0, professionalIds: ["ana"] };
const buco = { _id: B, name: "Buço", durationMin: 15, priceCents: 2500, bufferMin: 5, professionalIds: ["ana", "julia"] };
const limpeza = { _id: C, name: "Limpeza", durationMin: 60, priceCents: 12000, bufferMin: 10, professionalIds: ["julia"] };
const cilios = { _id: D, name: "Cílios", durationMin: 90, priceCents: 15000, bufferMin: 10, professionalIds: ["ana"] };

eq("parse ok", parseServiceIds(`${A},${B}`), [A, B]);
eq("parse array", parseServiceIds([A, B]), [A, B]);
eq("parse vazio", parseServiceIds(""), null);
eq("parse repetido", parseServiceIds(`${A},${A}`), null);
eq("parse mais de 3", parseServiceIds(`${A},${B},${C},${D}`), null);
eq("parse id inválido", parseServiceIds("abc"), null);

const combo = combineServices([sobrancelha, buco])!;
eq("nome", combo.name, "Sobrancelha + Buço");
eq("duração somada", combo.durationMin, 55);
eq("intervalo = maior, uma vez", combo.bufferMin, 5);
eq("preço somado", combo.priceCents, 7500);
eq("quem faz tudo", combo.professionalIds, ["ana"]);
eq("itens", combo.items.map((i) => i.serviceId), [A, B]);
eq("sem profissional em comum", commonProfessionals([sobrancelha, limpeza]), []);
eq("combinação vazia", combineServices([]), null);

eq("pode adicionar buço à sobrancelha", canAddService([sobrancelha], buco), true);
eq("não pode limpeza com sobrancelha (outra profissional)", canAddService([sobrancelha], limpeza), false);
eq("não pode o 4º", canAddService([sobrancelha, buco, cilios], { professionalIds: ["ana"] }), false);
console.log(fails ? `${fails} FALHAS` : "TODOS OK");
process.exit(fails ? 1 : 0);
