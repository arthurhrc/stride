import { NextResponse } from "next/server";
import { requireOwner, requireSpace } from "@/lib/access";
import { notFound, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";
import { loadSpace, spaceFingerprint } from "@/lib/space-data";

export const GET = route({}, async ({ req, user, params }) => {
  const { id } = await requireSpace(user.id, params.id);
  // O resumo vem antes dos dados: se algo mudar no meio, a próxima consulta percebe.
  const headers = { ETag: `"${await spaceFingerprint(id)}"`, "Cache-Control": "private, no-store" };
  // Ao comprimir a resposta, a Vercel marca o ETag como fraco (W/"...").
  const known = req.headers.get("If-None-Match")?.replace(/^W\//, "");
  if (known === headers.ETag) return new Response(null, { status: 304, headers });

  const space = await loadSpace(user.id, id);
  if (!space) throw notFound();
  return NextResponse.json(space, { headers });
});

export const PATCH = route({ body: schemas.updateSpace }, async ({ user, params, body }) => {
  const { id } = await requireSpace(user.id, params.id);
  return prisma.space.update({ where: { id }, data: body });
});

export const DELETE = route({}, async ({ user, params }) => {
  const { id, workspaceId } = await requireSpace(user.id, params.id);
  await requireOwner(user.id, workspaceId);
  // As tarefas saem primeiro: o banco impede apagar um status que ainda está em uso.
  await prisma.$transaction([
    prisma.task.deleteMany({ where: { list: { spaceId: id } } }),
    prisma.space.delete({ where: { id } }),
  ]);
  return { ok: true };
});
