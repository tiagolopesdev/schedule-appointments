import { Box, Chip, TextField, Typography } from "@mui/material";
import { Content, EmptyState, ListCard, PageHeader, Row } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import { Customer } from "@/domain/models";
import { formatPhone, onlyDigits, plain } from "@/shared/utils/format";
import { C } from "@/shared/theme/colors";
import type { CustomerT } from "@/domain/types";

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const ctx = await loadContext();
  const term = q.trim();
  const filter: Record<string, unknown> = { businessId: ctx.business._id };
  if (term) {
    const digits = onlyDigits(term);
    const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = digits.length >= 3 ? [{ name: rx }, { phone: new RegExp(digits) }] : [{ name: rx }];
  }
  const customers = plain<CustomerT[]>(await Customer.find(filter).sort({ name: 1 }).limit(100).lean());

  return (
    <>
      <PageHeader title="Clientes" subtitle="Histórico, faltas e bloqueios" />
      <Content>
        <form>
          <TextField name="q" size="small" placeholder="Buscar por nome ou telefone" defaultValue={q} />
        </form>
        <ListCard>
          {customers.length === 0 && <EmptyState>{term ? "Nenhum cliente encontrado." : "Os clientes aparecem aqui após o primeiro agendamento."}</EmptyState>}
          {customers.map((c) => (
            <Row key={c._id} href={`/admin/clientes/${c._id}`}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h3" noWrap>{c.name}</Typography>
                <Typography variant="body2" color="text.secondary">{formatPhone(c.phone)}</Typography>
              </Box>
              {c.noShows > 0 && <Chip size="small" label={`${c.noShows} falta${c.noShows > 1 ? "s" : ""}`} sx={{ bgcolor: C.fewBg, color: C.fewFg }} />}
              {c.blocked && <Chip size="small" label="Bloqueado" sx={{ bgcolor: C.dangerBg, color: C.dangerFg }} />}
            </Row>
          ))}
        </ListCard>
      </Content>
    </>
  );
}
