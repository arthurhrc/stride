import { assertAssignable, requireObjective } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { objectiveInclude } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateObjective }, async ({ user, params, body }) => {
  const { id, space } = await requireObjective(user.id, params.id);
  await assertAssignable(space.workspaceId, body.ownerId);
  return prisma.objective.update({ where: { id }, data: body, include: objectiveInclude });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id } = await requireObjective(user.id, params.id);
  await prisma.objective.delete({ where: { id } });
  return { ok: true };
});
