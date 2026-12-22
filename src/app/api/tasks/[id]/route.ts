import {
  assertAssignable,
  assertListInSpace,
  assertSprintInSpace,
  assertStatusInSpace,
  requireTask,
} from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { taskInclude, userSummary } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const GET = route({}, async ({ user, params }) => {
  const { id } = await requireTask(user.id, params.id);
  return prisma.task.findUniqueOrThrow({
    where: { id },
    include: {
      ...taskInclude,
      comments: { include: { user: userSummary }, orderBy: { createdAt: "asc" } },
    },
  });
});

export const PATCH = route({ body: schemas.updateTask }, async ({ user, params, body }) => {
  const { id, space } = await requireTask(user.id, params.id);
  await assertStatusInSpace(space.id, body.statusId);
  await assertListInSpace(space.id, body.listId);
  await assertSprintInSpace(space.id, body.sprintId);
  await assertAssignable(space.workspaceId, body.assigneeId);
  return prisma.task.update({ where: { id }, data: body, include: taskInclude });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id } = await requireTask(user.id, params.id);
  await prisma.task.delete({ where: { id } });
  return { ok: true };
});
