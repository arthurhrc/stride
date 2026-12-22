import { requireSprint } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateSprint }, async ({ user, params, body }) => {
  const { id, spaceId } = await requireSprint(user.id, params.id);

  return prisma.$transaction(async (tx) => {
    // Só existe um sprint ativo por espaço.
    if (body.status === "active") {
      await tx.sprint.updateMany({
        where: { spaceId, status: "active", id: { not: id } },
        data: { status: "planning" },
      });
    }
    // O que não foi concluído volta para o backlog, para não sumir junto com o sprint.
    if (body.status === "completed") {
      await tx.task.updateMany({
        where: { sprintId: id, status: { type: { not: "done" } } },
        data: { sprintId: null },
      });
    }
    return tx.sprint.update({ where: { id }, data: body });
  });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id } = await requireSprint(user.id, params.id);
  // As tarefas voltam para o backlog pela regra ON DELETE SET NULL.
  await prisma.sprint.delete({ where: { id } });
  return { ok: true };
});
