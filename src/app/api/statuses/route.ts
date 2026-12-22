import { requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createStatus, status: 201 }, async ({ user, body }) => {
  await requireSpace(user.id, body.spaceId);
  const last = await prisma.taskStatus.aggregate({
    where: { spaceId: body.spaceId },
    _max: { order: true },
  });
  return prisma.taskStatus.create({ data: { ...body, order: (last._max.order ?? -1) + 1 } });
});
