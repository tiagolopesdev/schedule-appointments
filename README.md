# Agendamento de Atendimentos — Frontend (Next.js)

Painel do negócio (admin) para barbearias, estética e salões. Mobile primeiro.

**Stack:** Next.js 16 (App Router, Server Actions) · React 19 · Material UI 9 · MongoDB (Mongoose 9) · login por e-mail e senha (JWT em cookie httpOnly).

## Rodando pela primeira vez

1. **Node 20.9+** instalado (`node -v`).
2. **MongoDB Atlas** (gratuito):
   - Crie um cluster M0 em https://cloud.mongodb.com
   - *Database Access*: crie um usuário e senha
   - *Network Access*: libere seu IP (ou `0.0.0.0/0` para testes; necessário para a Vercel)
   - *Connect → Drivers*: copie a connection string
3. Configure o ambiente:
   ```bash
   cp .env.example .env.local   # no Windows: copy .env.example .env.local
   ```
   Preencha `MONGODB_URI` e `AUTH_SECRET`.
4. Instale e popule com dados de demonstração:
   ```bash
   npm install
   npm run seed
   ```
5. Rode:
   ```bash
   npm run dev
   ```
   Abra http://localhost:3000 (vai para o login do painel).

### Contas de demonstração (criadas pelo `npm run seed`)

| Negócio | Login | Senha | Cenário |
|---|---|---|---|
| Studio Bella (estética) | ana@studiobella.com | senha12345 | 2 profissionais; a dona também atende |
| Barbearia Navalha | rafael@navalha.com | senha12345 | 1 profissional (o dono) |

Também dá para criar um negócio novo em **/admin/cadastro**.

> Dica: use o DevTools do navegador no modo celular (Ctrl+Shift+M) — o painel foi desenhado para mobile.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run seed` | Recria os 2 negócios de demonstração (apaga só os dados deles) |
| `npm test` | Testes do cálculo de horários livres (não precisa de banco) |
| `npm run typecheck` / `npm run lint` | Checagem de tipos e lint |

## Telas do painel (`/admin`)

| Aba | Rota | O que tem |
|---|---|---|
| Agenda | `/admin` | Indicadores (hoje, ocupação da semana), filtro por profissional, calendário do mês com status do dia (disponível, poucas vagas, lotado, fechado), agendamentos do dia, botão **+** para encaixe |
| | `/admin/agendamentos/novo` | Encaixe pelo negócio: serviço → profissional (só aparece se houver mais de uma) → data → horários livres → cliente |
| | `/admin/agendamentos/[id]` | Detalhe; marcar concluído, falta ou cancelar (faltas contam para bloqueio automático) |
| Horários | `/admin/disponibilidade` | Seletor de profissional, horário semanal, exceções por data, link para regras |
| | `/admin/disponibilidade/[data]` | Editar um dia: fechar, horário especial, bloquear/liberar horários |
| | `/admin/regras` | Intervalo dos blocos, pausa, antecedência, janela da agenda, regras de segurança |
| Serviços | `/admin/servicos` | Lista com liga/desliga de visibilidade; cadastro com duração, preço, intervalo após, categoria e **quem realiza** |
| Equipe | `/admin/equipe` | Profissionais, cor na agenda, "atende clientes", serviços que realiza |
| Clientes | `/admin/clientes` | Busca, histórico, faltas, bloquear/desbloquear, chamar no WhatsApp |

## Página do cliente (`/[slug]`)

| Etapa | Rota | O que tem |
|---|---|---|
| Início | `/studio-bella` | Dados do negócio; escolha de **1 a 3 serviços** com barra de resumo (duração e preço total) |
| Profissional | `/studio-bella/profissional?servicos=a,b` | Só quem faz **todos** os serviços, com o próximo horário de cada uma. **Pulada** se só uma faz |
| Data e horário | `/studio-bella/horario?servicos=a,b&pro=&data=` | Calendário com status do dia + horários livres (manhã/tarde/noite) que cabem a duração total |
| Confirmar | `/studio-bella/confirmar?servicos=a,b&pro=&data=&hora=` | Resumo, nome e WhatsApp → reserva temporária → código de 6 dígitos |
| Agendamento | `/studio-bella/agendamento/[id]?c=token` | Confirmação, Google Agenda, falar com o negócio, cancelar |

**Vários serviços no mesmo horário** (regra em `src/domain/booking/selection.ts`):
- Até 3 serviços, feitos em sequência pela **mesma profissional**. Serviços que nenhuma profissional faz junto ficam desativados na lista ("agende separadamente").
- Duração e preço somados; o "intervalo após" entra uma vez, no fim (o maior entre os serviços).
- Conta como **1 agendamento** nos limites por cliente. O agendamento guarda a lista em `items`.
- O encaixe pelo painel também aceita até 3 serviços.
- Links antigos `/servico/[id]` redirecionam para o fluxo novo.

**Segurança do agendamento online** (configurável em Admin → Horários → Regras):
- **Reserva temporária:** ao informar o WhatsApp, o horário fica preso por N minutos (status `hold`) e é liberado sozinho se não confirmar.
- **Código por WhatsApp/SMS:** 6 dígitos, vale 10 min, até 5 tentativas, reenvio após 60 s. Depois de verificado, o aparelho é lembrado por 30 dias (cookie assinado) e não pede código de novo para aquele número.
- **Limites por cliente:** agendamentos futuros e por dia. Cliente bloqueado recebe mensagem neutra.
- **Limite de tentativas** por IP e por telefone (guardado no Mongo, funciona na Vercel).
- **Captcha invisível** (Cloudflare Turnstile): liga quando as chaves estão no `.env`.
- **Duas pessoas no mesmo horário:** quem reservou primeiro fica; a outra recebe "esse horário acabou de ser reservado".
- **Link do agendamento** tem um token secreto; sem ele a página dá 404. Cancelamento pelo link até a antecedência mínima.

**Testando sem provedor de mensagens:** em `npm run dev` o código aparece na própria tela e no terminal. Na Vercel, defina `OTP_DEV_SHOW_CODE=true` enquanto não houver provedor real (desligue antes de abrir para clientes reais).

## Arquitetura (por feature / modular)

```
src/
├── app/                 SÓ ROTAS. Arquivos finos que reexportam telas dos módulos.
│   ├── (admin)/admin/…      painel do negócio (/admin…)
│   ├── (booking)/[slug]/…   página pública do negócio (/studio-bella…)
│   ├── api/health/          diagnóstico de configuração
│   └── not-found.tsx
├── modules/             FEATURES. Um módulo nunca importa outro.
│   ├── admin/
│   │   ├── screens/         telas por área (agenda, availability, services, team, customers, auth…)
│   │   ├── components/      componentes do painel (AdminShell, BottomNav, ProSelect, StatusChip)
│   │   ├── actions/         Server Actions do painel
│   │   ├── auth/            login, sessão e cookie
│   │   └── data/            carregamento de dados do painel
│   └── booking/
│       ├── screens/         telas do cliente
│       ├── components/
│       └── data/            dados públicos do negócio pelo slug
├── domain/              REGRAS DE NEGÓCIO compartilhadas pelos módulos.
│   ├── models.ts            modelos Mongoose
│   ├── types.ts
│   ├── availability/        motor de horários livres (+ testes) e consultas
│   ├── business/            slugs reservados, categorias, expediente padrão
│   └── appointments/        rótulos de status
├── shared/              GENÉRICO, sem regra de negócio.
│   ├── components/          ui (PageHeader, ListCard…), form (SubmitButton…), MonthCalendar
│   ├── utils/               format, dates, form-state
│   ├── lib/                 db (conexão Mongo), messaging (envio de mensagens)
│   └── theme/               tema MUI e cores do Figma
└── proxy.ts             protege /admin (no Next 16 o "middleware" se chama "proxy")
scripts/seed.ts          dados de demonstração
```

### Regras de dependência

`app → modules → domain → shared`

| Camada | Pode importar de |
|---|---|
| `app` | `modules`, `domain`, `shared` |
| `modules/X` | o próprio `X`, `domain`, `shared` — **nunca outro módulo** |
| `domain` | `domain`, `shared` |
| `shared` | só `shared` |
| `scripts` | `domain`, `shared` |

As regras são verificadas pelo ESLint (`eslint-plugin-boundaries`, em `eslint.config.mjs`). Importar no sentido errado vira erro no editor e no `npm run lint`. Todo arquivo dentro de `src/` precisa estar numa dessas camadas.

**Onde colocar algo novo?**
- Usado por um módulo só → dentro do módulo.
- Regra de negócio usada pelos dois (horários, limites, status) → `domain/`.
- Genérico, serviria em qualquer projeto (botão, formatar data) → `shared/`.

### PWA (aplicativo instalável)

Dois apps instaláveis, cada um com seu manifest:

| App | Manifest | Abre em | Ícone |
|---|---|---|---|
| **Painel** (dona/dono) | `/admin.webmanifest` | `/admin` | `public/icons/` (calendário) |
| **Cada negócio** (clientes) | `/[slug]/manifest.webmanifest` | `/[slug]` | gerado: inicial do nome (`/[slug]/icone/192`) |

- **Service worker** (`public/sw.js`, registrado só em produção): guarda JS/CSS/ícones para abrir rápido. **Não guarda páginas nem dados** (agenda, horários, clientes); sem internet mostra `public/offline.html`. Ao mudar o `sw.js`, suba a constante `VERSION`.
- **Convite para instalar** (`InstallPrompt` em `src/shared/components/pwa.tsx`): botão no Android/Chrome/Edge e instruções no iPhone (Safari não tem botão). Aparece na página do negócio, na confirmação do agendamento e na Agenda do painel; some por 30 dias ao fechar.
- **iPhone:** ícone e nome vêm de `apple-touch-icon` e `appleWebApp` nos layouts.
- **Testar:** `npm run build && npm start`, abrir no Chrome → DevTools → Application (Manifest / Service workers / Offline). Instalação exige HTTPS (ou localhost).
- O ícone dos negócios usa a fonte `assets/fonts/Inter-Bold.otf` (licença OFL em `assets/fonts/Inter-LICENSE.txt`).

### Feedback de carregamento

Toda ação mostra resposta imediata (em `src/shared/components/navigation-feedback.tsx`):
- **Barra no topo** em qualquer navegação, inclusive as que só mudam a URL (data, mês, filtro). O `loading.tsx` do Next não cobre esse caso.
- **Item tocado** (dia, horário, seta do mês, profissional, "Continuar") mostra um spinner (`LinkPendingOverlay` / `LinkPendingSwap`, via `useLinkStatus`).
- **Área que vai mudar** fica esmaecida com aviso (`<PendingRegion label="Carregando horários…">`).
- **Troca de tela:** `loading.tsx` com `PageSkeleton`. Não use `loading.tsx` em telas cujos filtros ficam na URL (agenda, horários), porque ele apagaria a tela inteira a cada toque.
- **Botões de formulário:** `SubmitButton` e `InlineSubmitButton` mostram spinner enquanto a ação roda.
- Navegação por código (`router.push`) deve chamar `start()` de `useNavigationPending()` antes.

### Convenções

- Pastas, arquivos e código em **inglês**; URLs e textos da interface em **português**.
- Uma rota em `app/` só reexporta a tela: `export { default } from "@/modules/admin/screens/agenda/AgendaScreen";`
- Imports sempre pelo alias `@/` entre pastas diferentes.
- Página pública na raiz (`/[slug]`): endereços reservados ficam em `src/domain/business/reserved-slugs.ts` e são bloqueados no cadastro.

## Decisões importantes

- **Plataforma multi-negócio:** todo dado tem `businessId`; cada negócio terá sua página pública por `slug`.
- **Agenda por profissional:** disponibilidade, exceções e agendamentos são sempre de uma profissional. Com uma só, as telas escondem filtros e seletores.
- **Datas e horas:** datas como `YYYY-MM-DD` e horários como minutos desde 00:00, no fuso do negócio (`America/Sao_Paulo`), para evitar erros de fuso.
- **Segurança (para o fluxo do cliente):** regras já existem no banco e na tela de Regras — código por WhatsApp, reserva temporária, limite por cliente, bloqueio automático por faltas. A aplicação delas acontece quando o agendamento online do cliente for construído.

## Próximos passos

- Provedor real de mensagens (WhatsApp/SMS) em `src/lib/messaging.ts`.
- Deploy na Vercel: importar o repositório, **Root Directory = `frontend`**, configurar `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET` e `MESSAGING_PROVIDER`.
