import { assertAssignable, requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { objectiveInclude } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createObjective, status: 201 }, async ({ user, body }) => {
  const space = await requireSpace(user.id, body.spaceId);
  await assertAssignable(space.workspaceId, body.ownerId);
  const order = await prisma.objective.count({ where: { spaceId: space.id } });
  return prisma.objective.create({ data: { ...body, order }, include: objectiveInclude });
});
