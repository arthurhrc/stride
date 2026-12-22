import { notFound, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";
import { defaultSpaceContent } from "@/lib/space-defaults";

export const POST = route({ body: schemas.createSpace, status: 201 }, async ({ user, body }) => {
  const { workspaceSlug, ...data } = body;
  const workspace = await prisma.workspace.findFirst({
    where: { slug: workspaceSlug, members: { some: { userId: user.id } } },
  });
  if (!workspace) throw notFound();
  return prisma.space.create({ data: { ...data, workspaceId: workspace.id, ...defaultSpaceContent } });
});
