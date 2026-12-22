import { randomUUID } from "node:crypto";
import { fillDemoWorkspace } from "./demo-content";
import { prisma } from "./prisma";

// Domínio reservado que nunca existe de verdade: identifica as contas de demonstração.
const DEMO_DOMAIN = "@demo.invalid";
export const DEMO_DURATION_MS = 24 * 60 * 60 * 1000;

export function isDemoEmail(email: string) {
  return email.toLowerCase().endsWith(DEMO_DOMAIN);
}

function demoPerson(name: string, avatarColor: string) {
  // A senha não é um hash válido, então ninguém entra nessas contas pelo login.
  return { id: randomUUID(), name, avatarColor, email: `${randomUUID()}${DEMO_DOMAIN}`, password: "sem-senha" };
}

/** Cria um workspace só do visitante, já com exemplos, e devolve o id do usuário. */
export async function createDemo() {
  const owner = demoPerson("Visitante", "#6366f1");
  const design = demoPerson("Bia Souza", "#db2777");
  const dev = demoPerson("Caio Lima", "#0f766e");
  const workspaceId = randomUUID();

  await prisma.$transaction([
    prisma.user.createMany({ data: [owner, design, dev] }),
    prisma.workspace.create({
      data: { id: workspaceId, name: "Time de exemplo", slug: `demo-${workspaceId.slice(0, 13)}`, color: "#1c1b33" },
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
  const user = { email: { endsWith: DEMO_DOMAIN }, createdAt };
  const expired = await prisma.workspace.findMany({
    where: { createdAt, members: { some: { user }, every: { user: { email: { endsWith: DEMO_DOMAIN } } } } },
    select: { id: true },
    take: 20,
  });
  if (!expired.length) return 0;

  const space = { workspaceId: { in: expired.map((workspace) => workspace.id) } };
  const users = await prisma.workspaceMember.findMany({ where: space, select: { userId: true } });
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { list: { space } } }),
    prisma.workspace.deleteMany({ where: { id: space.workspaceId } }),
    prisma.user.deleteMany({
      where: { ...user, id: { in: users.map((member) => member.userId) }, workspaces: { none: {} } },
    }),
  ]);
  return expired.length;
}
