import { assertStatusInSpace, requireTask } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";
import { placeBefore } from "@/lib/task-order";

/** Move a tarefa para uma coluna do quadro, na posição escolhida. */
export const POST = route({ body: schemas.moveTask }, async ({ user, params, body }) => {
  const { id, space } = await requireTask(user.id, params.id);
  await assertStatusInSpace(space.id, body.statusId);

  await prisma.$transaction(async (tx) => {
    const column = await tx.task.findMany({
      where: { statusId: body.statusId },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      select: { id: true, order: true },
    });
    const currentOrder = new Map(column.map((task) => [task.id, task.order]));
    const ids = placeBefore(column.map((task) => task.id), id, body.beforeId);

    await tx.task.update({ where: { id }, data: { statusId: body.statusId, order: ids.indexOf(id) } });
    for (const [order, taskId] of ids.entries()) {
      if (taskId !== id && currentOrder.get(taskId) !== order) {
        await tx.task.updateMany({ where: { id: taskId }, data: { order } });
      }
    }
  });
  return { ok: true };
});
