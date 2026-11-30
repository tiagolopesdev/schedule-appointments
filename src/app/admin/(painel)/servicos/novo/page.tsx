import { Content, PageHeader } from "@/components/ui";
import { loadContext } from "@/lib/data";
import { categoriesFor } from "../categories";
import ServiceForm from "../ServiceForm";

export default async function NovoServicoPage() {
  const ctx = await loadContext();
  return (
    <>
      <PageHeader title="Novo serviço" backHref="/admin/servicos" />
      <Content>
        <ServiceForm
          pros={ctx.pros.map((p) => ({ _id: p._id, name: p.name, color: p.color, active: p.active }))}
          categories={categoriesFor(ctx.business.category, ctx.services)}
          slotIntervalMin={ctx.business.rules.slotIntervalMin}
        />
      </Content>
    </>
  );
}
