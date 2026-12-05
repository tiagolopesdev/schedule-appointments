import { notFound } from "next/navigation";
import { Content, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import { categoriesFor } from "@/domain/business/categories";
import ServiceForm from "@/modules/admin/screens/services/ServiceForm";

export default async function EditarServicoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await loadContext();
  const service = ctx.services.find((s) => s._id === id);
  if (!service) notFound();
  return (
    <>
      <PageHeader title="Editar serviço" subtitle={service.name} backHref="/admin/servicos" />
      <Content>
        <ServiceForm
          service={service}
          pros={ctx.pros.map((p) => ({ _id: p._id, name: p.name, color: p.color, active: p.active }))}
          categories={categoriesFor(ctx.business.category, ctx.services)}
          slotIntervalMin={ctx.business.rules.slotIntervalMin}
        />
      </Content>
    </>
  );
}
