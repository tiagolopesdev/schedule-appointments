import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

/**
 * Arquitetura por feature — regras de dependência entre camadas:
 *
 *   app → modules → domain → shared
 *
 * - app:     rotas do Next (finas). Pode usar módulos, domain e shared.
 * - modules: features (admin, booking). Um módulo NUNCA importa outro.
 * - domain:  regras de negócio compartilhadas. Não conhece telas nem módulos.
 * - shared:  genérico, sem regra de negócio. Só importa de shared.
 * - scripts: seed e utilitários de linha de comando. Usam domain e shared.
 */
const architecture = {
  files: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
  plugins: { boundaries },
  settings: {
    "import/resolver": { typescript: { alwaysTryTypes: true, project: "./tsconfig.json" } },
    "boundaries/elements": [
      { type: "app", pattern: "src/app" },
      { type: "module", pattern: "src/modules/*", capture: ["moduleName"] },
      { type: "domain", pattern: "src/domain" },
      { type: "shared", pattern: "src/shared" },
      { type: "script", pattern: "scripts" },
    ],
    // proxy.ts precisa ficar na raiz de src/ (convenção do Next): tratado como parte de "app"
    "boundaries/files": [{ pattern: "src/proxy.ts", category: "app-entry" }],
  },
  rules: {
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        message:
          "Dependência proibida: {{ from.element.types.[0] }} → {{ to.element.types.[0] }}. Ordem permitida: app → modules → domain → shared (e um módulo não importa outro).",
        policies: [
          { from: { element: { type: "app" } }, allow: { to: { element: { types: ["app", "module", "domain", "shared"] } } } },
          { from: { file: { categories: "app-entry" } }, allow: { to: { element: { types: ["module", "domain", "shared"] } } } },
          { from: { element: { type: "module" } }, allow: { to: { element: { types: ["domain", "shared"] } } } },
          {
            from: { element: { type: "module" } },
            allow: { to: { element: { type: "module", captured: { moduleName: "{{ from.element.captured.moduleName }}" } } } },
          },
          { from: { element: { type: "domain" } }, allow: { to: { element: { types: ["domain", "shared"] } } } },
          { from: { element: { type: "shared" } }, allow: { to: { element: { type: "shared" } } } },
          { from: { element: { type: "script" } }, allow: { to: { element: { types: ["domain", "shared"] } } } },
        ],
      },
    ],
    // Todo arquivo em src/ precisa pertencer a uma camada (evita pastas "soltas")
    "boundaries/no-unknown-files": "error",
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  architecture,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
