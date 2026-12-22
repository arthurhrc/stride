import { requireObjective } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createKeyResult, status: 201 }, async ({ user, body }) => {
  const { id: objectiveId } = await requireObjective(user.id, body.objectiveId);
  const order = await prisma.keyResult.count({ where: { objectiveId } });
  return prisma.keyResult.create({ data: { ...body, order } });
});
