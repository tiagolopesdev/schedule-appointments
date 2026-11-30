import { redirect } from "next/navigation";

// Por enquanto só existe o painel do negócio. A página pública do cliente
// (/[slug]) entra quando o fluxo do cliente for desenvolvido.
export default function Home() {
  redirect("/admin");
}
