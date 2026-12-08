// Endereços que um negócio NÃO pode usar como slug, porque a página pública do
// negócio fica na raiz (app.com/studio-bella) e disputaria a URL com rotas da plataforma.
// Inclui rotas que já existem e palavras reservadas para o futuro.

export const RESERVED_SLUGS = new Set([
  // rotas atuais
  "admin", "api", "offline", "offline.html", "icons", "sw.js", "admin.webmanifest",
  // conta e autenticação
  "login", "entrar", "sair", "logout", "cadastro", "cadastrar", "registro", "conta", "minha-conta", "perfil", "senha",
  // plataforma / institucional
  "app", "painel", "dashboard", "ajuda", "suporte", "contato", "sobre", "planos", "precos", "preco", "assinatura",
  "termos", "privacidade", "politica-de-privacidade", "blog", "docs", "status", "health", "novidades",
  // produto
  "agendar", "agendamento", "agendamentos", "reservar", "buscar", "busca", "explorar", "negocios", "empresas",
  "profissionais", "servicos", "categorias", "cidades",
  // técnicos
  "www", "mail", "email", "static", "public", "assets", "images", "img", "cdn", "_next", "null", "undefined",
  "favicon.ico", "robots.txt", "sitemap.xml", "manifest.json",
]);

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.toLowerCase());
}

/** Formato válido e não reservado. */
export function isValidBusinessSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && !isReservedSlug(slug);
}
