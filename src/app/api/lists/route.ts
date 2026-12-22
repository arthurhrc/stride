import { requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createList, status: 201 }, async ({ user, body }) => {
  await requireSpace(user.id, body.spaceId);
  const order = await prisma.taskList.count({ where: { spaceId: body.spaceId } });
  return prisma.taskList.create({ data: { ...body, order } });
});
