# Stride

> Work smarter, move faster.

Plataforma de gestão de projetos moderna com suporte a múltiplas metodologias ágeis, Kanban drag & drop, múltiplas vistas e colaboração em equipe.

**[Testar agora](https://stride-orpin-ten.vercel.app/demo)**: abre um workspace só seu, já com exemplos, sem cadastro. Ele é apagado depois de 24 horas.

## Metodologias suportadas

| Metodologia | Descrição |
|---|---|
| 🗂️ **Kanban** | Quadro visual com drag & drop entre colunas de status |
| 🏃 **Scrum** | Product backlog, sprints, board e progresso por story points |
| 🎯 **OKR** | Objetivos com resultados-chave e barras de progresso |
| 🧩 **Business Canvas** | 9 blocos do Business Model Canvas com sticky notes |
| 🔄 **Retrospectiva** | Start/Stop/Continue com votação e exportação de ações |

## Recursos

- **Quadro** com arrastar e soltar por mouse, toque ou teclado, e ordem salva
- **Vista de lista** com agrupamento
- **Detalhe da tarefa** em painel lateral, com edição inline e comentários
- **Prioridade, responsável e prazo**, com indicador de atraso
- **Story points** no Scrum, sugeridos pela prioridade quando não há estimativa
- **Status e listas** configuráveis por espaço
- **Membros** por workspace, com papéis de dono e membro
- **Troca de metodologia** sem perder o conteúdo do espaço
- **Busca** de tarefas
- **Tema claro e escuro**
- **Layout para celular**

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS v4 + Radix UI |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable |
| Backend | Next.js Route Handlers (REST API) |
| Banco de dados | Prisma + PostgreSQL (Neon) |
| Auth | Sessões com cookies httpOnly |
| Deploy | Vercel |

## Rodando localmente

Requer Node 20.19+ (ou 22.12+), Yarn 1 e um PostgreSQL, local ou do [Neon](https://neon.tech).

```bash
git clone https://github.com/arthurhrc/stride.git
cd stride
cp .env.example .env   # ajuste DATABASE_URL e DIRECT_URL
yarn install
yarn db:migrate
yarn db:seed           # apaga o banco e cria os dados de demonstração
yarn dev
```

Acesse: <http://localhost:3000>

## Qualidade

```bash
yarn lint
yarn typecheck
yarn test   # usa o banco local de TEST_DATABASE_URL, apagado a cada execução
```

## Conta criada pelo seed

| Usuário | E-mail | Senha |
|---|---|---|
| Arthur Carvalho | `arthur@demo.com` | demo123 |

---

Desenvolvido por Arthur Carvalho como projeto de portfólio full stack.
