import { createHash, randomUUID } from "node:crypto";
import { ApiError } from "./api";
import { fillDemoWorkspace } from "./demo-content";
import { prisma } from "./prisma";

// Domínio reservado que nunca existe de verdade: identifica as contas de demonstração.
const DEMO_DOMAIN = "@demo.invalid";
const HOUR_MS = 60 * 60 * 1000;
export const DEMO_DURATION_MS = 24 * HOUR_MS;

const MAX_PER_VISITOR_PER_HOUR = 8;
const MAX_ACTIVE = 300;
const CLEANUP_BATCH = 20;

export function isDemoEmail(email: string) {
  return email.toLowerCase().endsWith(DEMO_DOMAIN);
}

/** Código do visitante derivado do IP. O endereço em si não é guardado. */
function visitorCode(ip: string) {
  return createHash("sha256").update(`${process.env.DATABASE_URL}:${ip}`).digest("hex").slice(0, 16);
}

function demoPerson(name: string, avatarColor: string, prefix = "equipe") {
  // A senha não é um hash válido, então ninguém entra nessas contas pelo login.
  return { id: randomUUID(), name, avatarColor, email: `${prefix}.${randomUUID()}${DEMO_DOMAIN}`, password: "sem-senha" };
}

// O limite é contado no banco, porque a memória não é compartilhada entre as instâncias.
async function assertWithinLimits(code: string) {
  const demos = { email: { endsWith: DEMO_DOMAIN } };
  const [recent, active] = await prisma.$transaction([
    prisma.user.count({
      where: { email: { startsWith: `${code}.`, endsWith: DEMO_DOMAIN }, createdAt: { gt: new Date(Date.now() - HOUR_MS) } },
    }),
    prisma.workspace.count({ where: { members: { some: { role: "owner", user: demos } } } }),
  ]);
  if (recent >= MAX_PER_VISITOR_PER_HOUR || active >= MAX_ACTIVE) {
    throw new ApiError(429, "Muitas demonstrações abertas. Tente de novo mais tarde ou crie uma conta.");
  }
}

/** Cria um workspace só do visitante, já com exemplos, e devolve o id do usuário. */
export async function createDemo(ip: string) {
  const code = visitorCode(ip);
  await assertWithinLimits(code);

  const owner = demoPerson("Visitante", "#6366f1", code);
  const design = demoPerson("Bia Souza", "#db2777");
  const dev = demoPerson("Caio Lima", "#0f766e");
  const workspaceId = randomUUID();

  await prisma.$transaction([
    prisma.user.createMany({ data: [owner, design, dev] }),
    prisma.workspace.create({
      data: { id: workspaceId, name: "Time de exemplo", slug: `demo-${workspaceId.slice(0, 13)}`, color: "#6d5ae6" },
    }),
    prisma.workspaceMember.createMany({
      data: [
        { userId: owner.id, workspaceId, role: "owner" },
        { userId: design.id, workspaceId },
        { userId: dev.id, workspaceId },
      ],
    }),
  ]);
  await fillDemoWorkspace(prisma, workspaceId, { owner: owner.id, design: design.id, dev: dev.id });
  return owner.id;
}

/**
 * Apaga demonstrações vencidas. Um workspace só entra se todos os participantes forem
 * contas de demonstração, para nunca alcançar dados de alguém real.
 */
export async function removeExpiredDemos(now = Date.now()) {
  const createdAt = { lt: new Date(now - DEMO_DURATION_MS) };
  const isDemo = { email: { endsWith: DEMO_DOMAIN } };
  let removed = 0;

  while (true) {
    const batch = await prisma.workspace.findMany({
      where: { createdAt, members: { some: {}, every: { user: isDemo } } },
      select: { id: true },
      take: CLEANUP_BATCH,
    });
    if (!batch.length) break;
    const ids = batch.map((workspace) => workspace.id);
    await prisma.$transaction([
      prisma.task.deleteMany({ where: { list: { space: { workspaceId: { in: ids } } } } }),
      prisma.workspace.deleteMany({ where: { id: { in: ids } } }),
    ]);
    removed += batch.length;
  }

  // Inclui quem o visitante removeu do workspace antes de ele vencer.
  await prisma.user.deleteMany({
    where: {
      ...isDemo,
      createdAt,
      workspaces: { none: {} },
      createdTasks: { none: {} },
      comments: { none: {} },
      retroCards: { none: {} },
    },
  });
  return removed;
}
