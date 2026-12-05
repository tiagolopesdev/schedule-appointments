import { Content, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import { categoriesFor } from "@/domain/business/categories";
import ServiceForm from "@/modules/admin/screens/services/ServiceForm";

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
