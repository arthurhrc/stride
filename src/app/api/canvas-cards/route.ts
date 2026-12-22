import { requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createCanvasCard, status: 201 }, async ({ user, body }) => {
  await requireSpace(user.id, body.spaceId);
  const order = await prisma.canvasCard.count({ where: { spaceId: body.spaceId, block: body.block } });
  return prisma.canvasCard.create({ data: { ...body, order } });
});
