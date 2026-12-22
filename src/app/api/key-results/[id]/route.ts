import { requireKeyResult } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";

export const PATCH = route({ body: schemas.updateKeyResult }, async ({ user, params, body }) => {
  const { id } = await requireKeyResult(user.id, params.id);
  return prisma.keyResult.update({ where: { id }, data: body });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id } = await requireKeyResult(user.id, params.id);
  await prisma.keyResult.delete({ where: { id } });
  return { ok: true };
});
