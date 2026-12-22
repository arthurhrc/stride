import { requireList } from "@/lib/access";
import { ApiError, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateList }, async ({ user, params, body }) => {
  const { id } = await requireList(user.id, params.id);
  return prisma.taskList.update({ where: { id }, data: body });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id, spaceId } = await requireList(user.id, params.id);
  // Apagar a lista apagaria as tarefas junto.
  if (await prisma.task.count({ where: { listId: id } })) {
    throw new ApiError(409, "Exclua ou mova as tarefas desta lista antes de excluí-la");
  }
  if ((await prisma.taskList.count({ where: { spaceId } })) === 1) {
    throw new ApiError(409, "O espaço precisa de pelo menos uma lista");
  }
  await prisma.taskList.delete({ where: { id } });
  return { ok: true };
});
