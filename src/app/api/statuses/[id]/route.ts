import { requireStatus } from "@/lib/access";
import { ApiError, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";
import { placeBefore } from "@/lib/task-order";

export const PATCH = route({ body: schemas.updateStatus }, async ({ user, params, body }) => {
  const { id, spaceId } = await requireStatus(user.id, params.id);
  const { beforeId, ...data } = body;
  return prisma.$transaction(async (tx) => {
    if (beforeId) {
      const statuses = await tx.taskStatus.findMany({ where: { spaceId }, orderBy: { order: "asc" } });
      const ids = placeBefore(statuses.map((s) => s.id), id, beforeId);
      for (const [order, statusId] of ids.entries()) {
        await tx.taskStatus.update({ where: { id: statusId }, data: { order } });
      }
    }
    return tx.taskStatus.update({ where: { id }, data });
  });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id, spaceId } = await requireStatus(user.id, params.id);
  if (await prisma.task.count({ where: { statusId: id } })) {
    throw new ApiError(409, "Mova as tarefas deste status antes de excluí-lo");
  }
  if ((await prisma.taskStatus.count({ where: { spaceId } })) === 1) {
    throw new ApiError(409, "O espaço precisa de pelo menos um status");
  }
  await prisma.taskStatus.delete({ where: { id } });
  return { ok: true };
});
