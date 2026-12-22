import { requireCanvasCard } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateCanvasCard }, async ({ user, params, body }) => {
  const { id } = await requireCanvasCard(user.id, params.id);
  return prisma.canvasCard.update({ where: { id }, data: body });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id } = await requireCanvasCard(user.id, params.id);
  await prisma.canvasCard.delete({ where: { id } });
  return { ok: true };
});
