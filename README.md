# Stride

Gestão de projetos em que cada time usa o próprio método: Kanban, Scrum, OKR, Business Canvas ou Retrospectiva.

**[Testar agora](https://stride-orpin-ten.vercel.app/demo)**: abre um workspace só seu, já com exemplos, sem cadastro. Ele expira em 24 horas.

![Quadro Kanban com tarefas em quatro colunas](public/telas/kanban.png)

| Scrum | OKR |
|---|---|
| ![Quadro do sprint com progresso em pontos](public/telas/scrum.png) | ![Objetivos com barras de progresso](public/telas/okr.png) |
| **Business Canvas** | **Retrospectiva** |
| ![Nove blocos do modelo de negócio](public/telas/canvas.png) | ![Colunas começar, parar e continuar](public/telas/retro.png) |

## Recursos

- Quadro com arrastar e soltar por mouse, toque ou teclado, e ordem salva
- Backlog, sprints e story points, sugeridos pela prioridade quando não há estimativa
- Objetivos com resultados-chave, Canvas com notas e retrospectiva com votação
- Tarefas com prioridade, responsável, prazo e comentários
- Status e listas configuráveis, e troca de metodologia sem perder conteúdo
- Workspaces com membros e papéis de dono e membro
- Tema claro e escuro, e layout para celular

## Decisões técnicas

**A tela responde antes do servidor.** Ao soltar uma tarefa, a posição muda na hora. Se a gravação falhar, a tarefa volta ao lugar e o motivo aparece. A regra que calcula a nova ordem é [a mesma função](src/lib/task-order.ts) no navegador e na API, então os dois lados não divergem.

**Permissão em um só lugar.** Toda rota passa por [`route()`](src/lib/api.ts), que resolve sessão, validação e erros, e por [`access.ts`](src/lib/access.ts), que só encontra registros de workspaces da pessoa. Quem não participa recebe 404, sem saber se o registro existe. Responsáveis, listas e sprints enviados pelo cliente também são conferidos.

**Prazo é dia, não instante.** Um prazo gravado à meia-noite UTC aparecia como o dia anterior no Brasil. As datas são lidas em UTC, e o atraso só conta quando o dia termina no fuso de São Paulo. Está em [`dates.ts`](src/lib/dates.ts).

**Demonstração isolada.** Cada visitante recebe um workspace próprio, criado em poucas inserções em lote. A [limpeza](src/lib/demo.ts) só alcança workspaces em que todos os participantes são contas de demonstração, e há teste para esse limite.

**Testes com banco de verdade.** As rotas são testadas contra um PostgreSQL montado pelas migrações, sem simular o Prisma. Isso cobre chaves estrangeiras, transações e votos simultâneos.

## Arquitetura

```mermaid
flowchart LR
  N[Navegador] -->|páginas| S[Server Components]
  N -->|ações| R["route(): sessão, validação e erros"]
  R --> A["access.ts: permissão por workspace"]
  S --> P[Prisma]
  A --> P
  P --> D[(PostgreSQL)]
```

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Radix UI, dnd-kit, Prisma 7 e PostgreSQL no Neon. Publicado na Vercel.

## Rodando localmente

Requer Node 20.19+ (ou 22.12+), Yarn 1 e um PostgreSQL, local ou do [Neon](https://neon.tech).

```bash
git clone https://github.com/arthurhrc/stride.git
cd stride
cp .env.example .env   # ajuste DATABASE_URL e DIRECT_URL
yarn install
yarn db:migrate
yarn db:seed           # opcional: apaga o banco e cria arthur@demo.com, senha demo123
yarn dev
```

```bash
yarn lint
yarn typecheck
yarn test              # usa o banco local de TEST_DATABASE_URL, apagado a cada execução
```

---

Projeto de [Arthur Carvalho](https://arthurhrc.vercel.app).
