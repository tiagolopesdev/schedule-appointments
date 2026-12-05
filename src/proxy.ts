import { NextResponse, type NextRequest } from "next/server";
import { verifySession } from "@/modules/admin/auth/token";

const PUBLIC_ADMIN = ["/admin/login", "/admin/cadastro"];

// Protege o painel: sem sessão válida, vai para o login.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_ADMIN.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const token = request.cookies.get("session")?.value;
  const session = token ? await verifySession(token) : null;
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
