import { requireRetroCard } from "@/lib/access";
import { ApiError, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { userSummary } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateRetroCard }, async ({ user, params, body }) => {
  const card = await requireRetroCard(user.id, params.id);
  if (body.content && card.authorId !== user.id) {
    throw new ApiError(403, "Só quem escreveu o card pode editá-lo");
  }
  return prisma.retroCard.update({
    where: { id: card.id },
    data: { content: body.content, votes: body.vote && { increment: 1 } },
    include: { author: userSummary },
  });
});

export const DELETE = route({}, async ({ user, params }) => {
  const card = await requireRetroCard(user.id, params.id);
  if (card.authorId !== user.id) throw new ApiError(403, "Só quem escreveu o card pode excluí-lo");
  await prisma.retroCard.delete({ where: { id: card.id } });
  return { ok: true };
});
