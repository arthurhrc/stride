import { ApiError, notFound } from "./api";
import { prisma } from "./prisma";

// Quem não participa do workspace recebe 404, sem saber se o registro existe.
const memberOf = (userId: string) => ({ workspace: { members: { some: { userId } } } });

export async function requireSpace(userId: string, id: string) {
  const space = await prisma.space.findFirst({ where: { id, ...memberOf(userId) } });
  if (!space) throw notFound();
  return space;
}

export async function requireList(userId: string, id: string) {
  const list = await prisma.taskList.findFirst({
    where: { id, space: memberOf(userId) },
    include: { space: true },
  });
  if (!list) throw notFound();
  return list;
}

export async function requireTask(userId: string, id: string) {
  const task = await prisma.task.findFirst({
    where: { id, list: { space: memberOf(userId) } },
    include: { list: { include: { space: true } } },
  });
  if (!task) throw notFound();
  return { ...task, space: task.list.space };
}

export async function requireSprint(userId: string, id: string) {
  const sprint = await prisma.sprint.findFirst({ where: { id, space: memberOf(userId) } });
  if (!sprint) throw notFound();
  return sprint;
}

export async function requireObjective(userId: string, id: string) {
  const objective = await prisma.objective.findFirst({
    where: { id, space: memberOf(userId) },
    include: { space: true },
  });
  if (!objective) throw notFound();
  return objective;
}

export async function requireKeyResult(userId: string, id: string) {
  const keyResult = await prisma.keyResult.findFirst({
    where: { id, objective: { space: memberOf(userId) } },
  });
  if (!keyResult) throw notFound();
  return keyResult;
}

export async function requireCanvasCard(userId: string, id: string) {
  const card = await prisma.canvasCard.findFirst({ where: { id, space: memberOf(userId) } });
  if (!card) throw notFound();
  return card;
}

export async function requireRetroCard(userId: string, id: string) {
  const card = await prisma.retroCard.findFirst({ where: { id, space: memberOf(userId) } });
  if (!card) throw notFound();
  return card;
}

/** Garante que a pessoa escolhida como responsável participa do workspace. */
export async function assertAssignable(workspaceId: string, userId: string | null | undefined) {
  if (!userId) return;
  const member = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (!member) throw new ApiError(400, "Essa pessoa não participa do workspace");
}

export async function assertStatusInSpace(spaceId: string, id: string | undefined) {
  if (!id) return;
  const status = await prisma.taskStatus.findFirst({ where: { id, spaceId } });
  if (!status) throw new ApiError(400, "Status inválido");
}

export async function assertListInSpace(spaceId: string, id: string | undefined) {
  if (!id) return;
  const list = await prisma.taskList.findFirst({ where: { id, spaceId } });
  if (!list) throw new ApiError(400, "Lista inválida");
}

export async function assertSprintInSpace(spaceId: string, id: string | null | undefined) {
  if (!id) return;
  const sprint = await prisma.sprint.findFirst({ where: { id, spaceId } });
  if (!sprint) throw new ApiError(400, "Sprint inválido");
  if (sprint.status === "completed") throw new ApiError(400, "Esse sprint já foi encerrado");
}

export async function requireStatus(userId: string, id: string) {
  const status = await prisma.taskStatus.findFirst({ where: { id, space: memberOf(userId) } });
  if (!status) throw notFound();
  return status;
}

export async function requireMembership(userId: string, workspaceId: string) {
  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (!membership) throw notFound();
  return membership;
}

export async function requireOwner(userId: string, workspaceId: string) {
  const membership = await requireMembership(userId, workspaceId);
  if (membership.role !== "owner") throw new ApiError(403, "Só quem é dono do workspace pode fazer isso");
  return membership;
}
