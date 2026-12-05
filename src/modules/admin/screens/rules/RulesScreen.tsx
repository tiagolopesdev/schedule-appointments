import { Content, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import RulesForm from "@/modules/admin/screens/rules/RulesForm";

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
