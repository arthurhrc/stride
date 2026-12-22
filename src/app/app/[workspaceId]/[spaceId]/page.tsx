import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { taskInclude, userSummary, objectiveInclude } from "@/lib/queries";
import { SpaceClient } from "./space-client";
import type { SpaceWithData } from "@/types";

interface Props {
  params: Promise<{ workspaceId: string; spaceId: string }>;
}

export default async function SpacePage({ params }: Props) {
  const { workspaceId, spaceId } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const space = await prisma.space.findUnique({
    where: { id: spaceId },
    include: {
      statuses: { orderBy: { order: "asc" } },
      lists: {
        orderBy: { order: "asc" },
        include: {
          tasks: {
            orderBy: { order: "asc" },
            include: taskInclude,
          },
        },
      },
      workspace: {
        include: {
          members: {
            where: { userId: session.user.id },
          },
        },
      },
      sprints: { orderBy: { order: "asc" } },
      objectives: {
        orderBy: { order: "asc" },
        include: objectiveInclude,
      },
      canvasCards: { orderBy: { order: "asc" } },
      retroCards: {
        orderBy: { votes: "desc" },
        include: { author: userSummary },
      },
    },
  });

  if (!space || !space.workspace.members.length || space.workspace.slug !== workspaceId) notFound();

  const workspaceMembers = await prisma.workspaceMember.findMany({
    where: { workspaceId: space.workspaceId },
    include: { user: userSummary },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { workspace: _ws, ...spaceData } = space;
  const currentUser = { id: session.user.id, name: session.user.name, avatarColor: session.user.avatarColor };
  const members = workspaceMembers.map((m) => m.user);

  return (
    <SpaceClient
      // Datas viram texto, o mesmo formato que a API devolve ao navegador.
      space={JSON.parse(JSON.stringify(spaceData)) as SpaceWithData}
      workspaceSlug={workspaceId}
      isOwner={space.workspace.members[0].role === "owner"}
      currentUser={currentUser}
      members={members}
    />
  );
}
