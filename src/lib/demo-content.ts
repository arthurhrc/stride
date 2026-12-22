import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { DEFAULT_STATUSES } from "./space-defaults";

interface People {
  owner: string;
  design: string;
  dev: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Meia-noite UTC de um dia próximo, o formato em que prazos são gravados. */
function dayFromNow(days: number) {
  return new Date(new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10));
}

/**
 * Preenche um workspace com um exemplo de cada metodologia.
 * Os ids são gerados aqui para tudo caber em poucas inserções em lote.
 */
export async function fillDemoWorkspace(prisma: PrismaClient, workspaceId: string, people: People) {
  const start = Date.now();
  const spaces = (
    [
      ["Design", "🎨", "kanban"],
      ["Desenvolvimento", "⚙️", "scrum"],
      ["Marketing", "📢", "okr"],
      ["Produto", "💡", "canvas"],
      ["Operações", "🔄", "retro"],
    ] as const
  ).map(([name, icon, methodologyType], index) => ({
    id: randomUUID(),
    name,
    icon,
    methodologyType,
    workspaceId,
    // A barra lateral ordena pela criação.
    createdAt: new Date(start + index),
  }));
  const [design, dev, marketing, product, operations] = spaces.map((space) => space.id);

  const statuses = spaces.flatMap((space) =>
    DEFAULT_STATUSES.map((status) => ({ ...status, id: randomUUID(), spaceId: space.id }))
  );
  const lists = spaces.map((space) => ({ id: randomUUID(), name: "Backlog", order: 0, spaceId: space.id }));
  const launch = { id: randomUUID(), name: "Lançamento", order: 1, spaceId: design };
  lists.push(launch);

  const sprint = randomUUID();
  const sprints = [
    { id: sprint, name: "Sprint 1", goal: "MVP com login e tarefas", status: "active", startDate: dayFromNow(-5), endDate: dayFromNow(9), order: 0, spaceId: dev },
    { id: randomUUID(), name: "Sprint 2", goal: "Integrações e publicação", status: "planning", order: 1, spaceId: dev },
  ];

  const task = (spaceId: string, status: number, data: { title: string; [field: string]: unknown }, index: number) => ({
    id: randomUUID(),
    creatorId: people.owner,
    priority: "normal",
    order: index,
    listId: lists.find((list) => list.spaceId === spaceId)!.id,
    statusId: statuses.filter((s) => s.spaceId === spaceId)[status].id,
    ...data,
  });

  const wireframes = task(design, 1, { title: "Criar wireframes das telas principais", priority: "high", assigneeId: people.design, dueDate: dayFromNow(2), listId: launch.id }, 0);
  const tasks = [
    wireframes,
    task(design, 0, { title: "Revisar paleta de cores", assigneeId: people.design, dueDate: dayFromNow(4), listId: launch.id }, 0),
    task(design, 0, { title: "Documentar componentes do design system", priority: "low" }, 1),
    task(design, 2, { title: "Aprovar identidade visual", priority: "urgent", assigneeId: people.owner, dueDate: dayFromNow(-1), listId: launch.id }, 0),
    task(design, 3, { title: "Exportar assets para o time de dev", assigneeId: people.design }, 0),
    task(dev, 3, { title: "Configurar autenticação", priority: "urgent", storyPoints: 8, sprintId: sprint, assigneeId: people.dev }, 0),
    task(dev, 3, { title: "Setup do banco de dados PostgreSQL", priority: "high", storyPoints: 5, sprintId: sprint, assigneeId: people.dev }, 1),
    task(dev, 1, { title: "Implementar CRUD de tarefas", priority: "high", storyPoints: 13, sprintId: sprint, assigneeId: people.dev, dueDate: dayFromNow(3) }, 0),
    task(dev, 2, { title: "Criar componentes de UI base", storyPoints: 8, sprintId: sprint, assigneeId: people.design }, 0),
    task(dev, 0, { title: "Testes das rotas de API", storyPoints: 5 }, 0),
    task(dev, 0, { title: "Publicar na Vercel", priority: "high", storyPoints: 3 }, 1),
    task(dev, 0, { title: "Documentação da API", priority: "low", storyPoints: 2 }, 2),
  ];

  const brand = randomUUID();
  const leads = randomUUID();

  const canvas: [string, string[]][] = [
    ["value_prop", ["Gestão ágil simples para times pequenos", "Cinco metodologias em um lugar"]],
    ["customer_segments", ["Startups de 5 a 50 pessoas", "Times de produto e tecnologia"]],
    ["channels", ["Conteúdo e SEO", "Indicação"]],
    ["customer_relations", ["Onboarding guiado", "Suporte por chat"]],
    ["revenue", ["Assinatura mensal por usuário"]],
    ["key_resources", ["Plataforma na nuvem", "Time de engenharia"]],
    ["key_activities", ["Desenvolvimento de produto", "Aquisição de clientes"]],
    ["key_partners", ["Neon, Vercel e Radix UI"]],
    ["cost_structure", ["Salários da equipe", "Infraestrutura"]],
  ];
  const noteColors = ["#fef9c3", "#dbeafe", "#dcfce7", "#fce7f3", "#ede9fe"];

  const retro: [string, string, number, string][] = [
    ["start", "Fazer pair programming com mais frequência", 4, people.dev],
    ["start", "Detalhar melhor os code reviews", 2, people.owner],
    ["stop", "Reuniões diárias longas demais", 5, people.design],
    ["stop", "Mexer no código sem criar uma branch", 3, people.dev],
    ["continue", "Retrospectivas a cada duas semanas", 6, people.owner],
    ["continue", "Registrar decisões técnicas no README", 3, people.dev],
  ];

  await prisma.$transaction([
    prisma.space.createMany({ data: spaces }),
    prisma.taskStatus.createMany({ data: statuses }),
    prisma.taskList.createMany({ data: lists }),
    prisma.sprint.createMany({ data: sprints }),
    prisma.task.createMany({ data: tasks }),
    prisma.taskComment.createMany({
      data: [
        { content: "Comecei pela página inicial e pelo quadro.", taskId: wireframes.id, userId: people.design },
        { content: "Ótimo. Pode deixar a versão de celular para depois.", taskId: wireframes.id, userId: people.owner, createdAt: new Date(start + 1000) },
      ],
    }),
    prisma.objective.createMany({
      data: [
        { id: brand, title: "Aumentar presença de marca", status: "on_track", ownerId: people.owner, order: 0, spaceId: marketing },
        { id: leads, title: "Gerar 50 leads qualificados", status: "at_risk", ownerId: people.design, order: 1, spaceId: marketing },
      ],
    }),
    prisma.keyResult.createMany({
      data: [
        { title: "Seguidores no LinkedIn", current: 1200, target: 5000, unit: "", order: 0, objectiveId: brand },
        { title: "Posts publicados por mês", current: 8, target: 12, unit: "", order: 1, objectiveId: brand },
        { title: "Taxa de engajamento", current: 3.2, target: 6, unit: "%", order: 2, objectiveId: brand },
        { title: "Leads gerados via inbound", current: 12, target: 30, unit: "", order: 0, objectiveId: leads },
        { title: "Conversão da landing page", current: 2.1, target: 5, unit: "%", order: 1, objectiveId: leads },
      ],
    }),
    prisma.canvasCard.createMany({
      data: canvas.flatMap(([block, notes], b) =>
        notes.map((content, order) => ({ block, content, order, color: noteColors[(b + order) % noteColors.length], spaceId: product }))
      ),
    }),
    prisma.retroCard.createMany({
      data: retro.map(([column, content, votes, authorId], order) => ({ column, content, votes, authorId, order, spaceId: operations })),
    }),
  ]);
}
