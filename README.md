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

## Estrutura

```
src/
  app/
    admin/
      (painel)/        telas logadas (layout com barra de abas)
      actions/         Server Actions (mutações)
      login/ cadastro/
  components/          UI compartilhada (MUI)
  lib/
    availability.ts    motor de horários livres (funções puras, testadas)
    data.ts            carregamento de dados do painel
    models.ts          modelos Mongoose
    messaging.ts       envio de mensagens desacoplado (provedor "console" em dev)
    session.ts token.ts  login por cookie
  proxy.ts             protege /admin (no Next 16 o "middleware" se chama "proxy")
scripts/
  seed.ts  test-availability.ts
```

## Decisões importantes

- **Plataforma multi-negócio:** todo dado tem `businessId`; cada negócio terá sua página pública por `slug`.
- **Agenda por profissional:** disponibilidade, exceções e agendamentos são sempre de uma profissional. Com uma só, as telas escondem filtros e seletores.
- **Datas e horas:** datas como `YYYY-MM-DD` e horários como minutos desde 00:00, no fuso do negócio (`America/Sao_Paulo`), para evitar erros de fuso.
- **Segurança (para o fluxo do cliente):** regras já existem no banco e na tela de Regras — código por WhatsApp, reserva temporária, limite por cliente, bloqueio automático por faltas. A aplicação delas acontece quando o agendamento online do cliente for construído.

## Próximos passos

- Fluxo do cliente (`/[slug]`): serviços → profissional → calendário → horários → telefone + código → confirmação.
- Provedor real de mensagens (WhatsApp/SMS) em `src/lib/messaging.ts`.
- Deploy na Vercel: importar o repositório, **Root Directory = `frontend`**, configurar `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET` e `MESSAGING_PROVIDER`.
