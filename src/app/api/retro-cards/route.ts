import { requireSpace } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { userSummary } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createRetroCard, status: 201 }, async ({ user, body }) => {
  await requireSpace(user.id, body.spaceId);
  const order = await prisma.retroCard.count({ where: { spaceId: body.spaceId, column: body.column } });
  return prisma.retroCard.create({
    data: { ...body, order, authorId: user.id },
    include: { author: userSummary },
  });
});
