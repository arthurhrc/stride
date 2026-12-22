import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { userSummary } from "@/lib/queries";
import { loadSpace } from "@/lib/space-data";
import { SpaceClient } from "./space-client";

interface Props {
  params: Promise<{ workspaceId: string; spaceId: string }>;
}

export default async function SpacePage({ params }: Props) {
  const { workspaceId, spaceId } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const [space, workspace] = await Promise.all([
    loadSpace(session.user.id, spaceId),
    prisma.workspace.findUnique({
      where: { slug: workspaceId },
      include: { members: { orderBy: { joinedAt: "asc" }, include: { user: userSummary } } },
    }),
  ]);
  if (!space || !workspace || space.workspaceId !== workspace.id) notFound();

  const { id, name, avatarColor } = session.user;

  return (
    <SpaceClient
      space={space}
      workspaceSlug={workspaceId}
      isOwner={workspace.members.some((m) => m.userId === id && m.role === "owner")}
      isShared={workspace.members.length > 1 && !isDemoEmail(session.user.email)}
      currentUser={{ id, name, avatarColor }}
      members={workspace.members.map((m) => m.user)}
    />
  );
}
