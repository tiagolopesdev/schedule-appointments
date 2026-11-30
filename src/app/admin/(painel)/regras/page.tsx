import { Content, PageHeader } from "@/components/ui";
import { loadContext } from "@/lib/data";
import RulesForm from "./RulesForm";

export default async function RegrasPage() {
  const ctx = await loadContext();
  return (
    <>
      <PageHeader title="Regras de agendamento" subtitle="Valem para todas as profissionais" backHref="/admin/disponibilidade" />
      <Content>
        <RulesForm rules={ctx.business.rules} />
      </Content>
    </>
  );
}
