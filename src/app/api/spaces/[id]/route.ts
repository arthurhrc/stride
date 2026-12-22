import { requireOwner, requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateSpace }, async ({ user, params, body }) => {
  const { id } = await requireSpace(user.id, params.id);
  return prisma.space.update({ where: { id }, data: body });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id, workspaceId } = await requireSpace(user.id, params.id);
  await requireOwner(user.id, workspaceId);
  // As tarefas saem primeiro: o banco impede apagar um status que ainda está em uso.
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { list: { spaceId: id } } }),
    prisma.space.delete({ where: { id } }),
  ]);
  return { ok: true };
});
