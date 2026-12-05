import PageSkeleton from "@/shared/components/PageSkeleton";

// Esqueleto exibido na hora ao abrir esta tela, enquanto o servidor responde.
export default function Loading() {
  return <PageSkeleton rows={6} highlight={false} />;
}
