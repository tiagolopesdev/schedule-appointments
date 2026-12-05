import { notFound } from "next/navigation";
import { Content, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import ProfessionalForm from "@/modules/admin/screens/team/ProfessionalForm";

export default async function EditarProfissionalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await loadContext();
  const pro = ctx.pros.find((p) => p._id === id);
  if (!pro) notFound();
  const isMe = pro.userId === ctx.session.userId;
  return (
    <>
      <PageHeader title={pro.name} subtitle={isMe ? "Você · Dona" : "Profissional"} backHref="/admin/equipe" />
      <Content>
        <ProfessionalForm
          pro={pro}
          isMe={isMe}
          services={ctx.services.map((s) => ({ _id: s._id, name: s.name, durationMin: s.durationMin }))}
          selectedServiceIds={ctx.services.filter((s) => s.professionalIds.includes(pro._id)).map((s) => s._id)}
          usedColors={ctx.pros.filter((p) => p._id !== pro._id).map((p) => p.color)}
        />
      </Content>
    </>
  );
}
