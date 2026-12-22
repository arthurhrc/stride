import { assertAssignable, assertSprintInSpace, assertStatusInSpace, requireList } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { taskInclude } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createTask, status: 201 }, async ({ user, body }) => {
  const { space } = await requireList(user.id, body.listId);
  await assertStatusInSpace(space.id, body.statusId);
  await assertSprintInSpace(space.id, body.sprintId);
  await assertAssignable(space.workspaceId, body.assigneeId);

  const last = await prisma.task.aggregate({
    where: { statusId: body.statusId },
    _max: { order: true },
  });
  return prisma.task.create({
    data: { ...body, creatorId: user.id, order: (last._max.order ?? -1) + 1 },
    include: taskInclude,
  });
});
