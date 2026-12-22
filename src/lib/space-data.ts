import { prisma } from "./prisma";
import { objectiveInclude, taskInclude, userSummary } from "./queries";
import type { SpaceWithData } from "@/types";

/**
 * Resumo do conteúdo do espaço, calculado em uma única consulta. Enquanto ele não muda,
 * a sincronização não precisa carregar o espaço de novo.
 */
export async function spaceFingerprint(id: string) {
  const [row] = await prisma.$queryRaw<{ hash: string }[]>`
    SELECT md5(concat_ws('|',
      (SELECT s::text FROM "stride"."Space" s WHERE s.id = ${id}),
      (SELECT string_agg(x::text, ',' ORDER BY x.id) FROM "stride"."TaskStatus" x WHERE x."spaceId" = ${id}),
      (SELECT string_agg(x::text, ',' ORDER BY x.id) FROM "stride"."TaskList" x WHERE x."spaceId" = ${id}),
      (SELECT string_agg(t::text, ',' ORDER BY t.id) FROM "stride"."Task" t
        JOIN "stride"."TaskList" l ON l.id = t."listId" WHERE l."spaceId" = ${id}),
      (SELECT count(*) FROM "stride"."TaskComment" c
        JOIN "stride"."Task" t ON t.id = c."taskId"
        JOIN "stride"."TaskList" l ON l.id = t."listId" WHERE l."spaceId" = ${id}),
      (SELECT string_agg(x::text, ',' ORDER BY x.id) FROM "stride"."Sprint" x WHERE x."spaceId" = ${id}),
      (SELECT string_agg(x::text, ',' ORDER BY x.id) FROM "stride"."Objective" x WHERE x."spaceId" = ${id}),
      (SELECT string_agg(k::text, ',' ORDER BY k.id) FROM "stride"."KeyResult" k
        JOIN "stride"."Objective" o ON o.id = k."objectiveId" WHERE o."spaceId" = ${id}),
      (SELECT string_agg(x::text, ',' ORDER BY x.id) FROM "stride"."CanvasCard" x WHERE x."spaceId" = ${id}),
      (SELECT string_agg(x::text, ',' ORDER BY x.id) FROM "stride"."RetroCard" x WHERE x."spaceId" = ${id})
    )) AS hash`;
  return row.hash;
}

/** Tudo que a tela de um espaço mostra, ou null para quem não participa do workspace. */
export async function loadSpace(userId: string, id: string): Promise<SpaceWithData | null> {
  const space = await prisma.space.findFirst({
    where: { id, workspace: { members: { some: { userId } } } },
    include: {
      statuses: { orderBy: { order: "asc" } },
      lists: {
        orderBy: { order: "asc" },
        include: { tasks: { orderBy: { order: "asc" }, include: taskInclude } },
      },
      sprints: { orderBy: { order: "asc" } },
      objectives: { orderBy: { order: "asc" }, include: objectiveInclude },
      canvasCards: { orderBy: { order: "asc" } },
      retroCards: { orderBy: { votes: "desc" }, include: { author: userSummary } },
    },
  });
  // Datas viram texto: a página e a API entregam o mesmo formato ao navegador.
  return space && JSON.parse(JSON.stringify(space));
}
