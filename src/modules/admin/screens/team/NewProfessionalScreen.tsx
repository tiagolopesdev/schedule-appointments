import { Content, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import ProfessionalForm from "@/modules/admin/screens/team/ProfessionalForm";

export default async function NovaProfissionalPage() {
  const ctx = await loadContext();
  return (
    <>
      <PageHeader title="Adicionar profissional" subtitle="Começa com expediente Ter–Sáb; ajuste depois" backHref="/admin/equipe" />
      <Content>
        <ProfessionalForm
          isMe={false}
          services={ctx.services.map((s) => ({ _id: s._id, name: s.name, durationMin: s.durationMin }))}
          selectedServiceIds={[]}
          usedColors={ctx.pros.map((p) => p.color)}
        />
      </Content>
    </>
  );
}
