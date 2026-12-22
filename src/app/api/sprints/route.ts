import { requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createSprint, status: 201 }, async ({ user, body }) => {
  await requireSpace(user.id, body.spaceId);
  const order = await prisma.sprint.count({ where: { spaceId: body.spaceId } });
  return prisma.sprint.create({ data: { ...body, goal: body.goal || null, order } });
});
