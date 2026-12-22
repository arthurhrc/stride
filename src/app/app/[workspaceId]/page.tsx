import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { AutoOpenCreate } from "@/components/sidebar/auto-open-create";
import { getMethodology } from "@/lib/methodologies";
import { MembersSection } from "@/components/workspace/members-section";
import { userSummary } from "@/lib/queries";
import { MenuButton } from "./workspace-shell";
import type { MethodologyType } from "@/types";

const VALID_METHODOLOGIES: MethodologyType[] = ["kanban", "scrum", "okr", "canvas", "retro"];

interface Props {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ openCreate?: string; methodology?: string }>;
}

export default async function WorkspaceHomePage({ params, searchParams }: Props) {
  const { workspaceId } = await params;
  const { openCreate, methodology } = await searchParams;
  const shouldOpenCreate = openCreate === "true" && VALID_METHODOLOGIES.includes(methodology as MethodologyType);
  const session = await getSession();
  if (!session) redirect("/login");

  const workspace = await prisma.workspace.findFirst({
    where: { slug: workspaceId, members: { some: { userId: session.user.id } } },
    include: {
      spaces: {
        orderBy: { createdAt: "asc" },
      },
      members: {
        orderBy: { joinedAt: "asc" },
        select: { role: true, user: userSummary },
      },
    },
  });
  if (!workspace) notFound();

  const totalSpaces = workspace.spaces.length;
  const totalMembers = workspace.members.length;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <MenuButton />
          <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white text-lg font-bold"
            style={{ backgroundColor: workspace.color }}>
            {workspace.name[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{workspace.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{totalMembers} membro{totalMembers !== 1 ? "s" : ""} · {totalSpaces} espaço{totalSpaces !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>

      {shouldOpenCreate && (
        <AutoOpenCreate workspaceSlug={workspaceId} methodology={methodology as MethodologyType} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {workspace.spaces.map((space) => (
          <Link key={space.id} href={`/app/${workspaceId}/${space.id}`}
            className={`group flex min-h-36 flex-col justify-between rounded-3xl p-5 text-gray-900 transition-transform hover:-translate-y-0.5 dark:text-gray-100 ${getMethodology(space.methodologyType).surface}`}>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{space.icon}</span>
              <div>
                <p className="font-display text-xl font-bold">{space.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-sm font-medium">
              {getMethodology(space.methodologyType).label}
            </div>
          </Link>
        ))}
        {totalSpaces === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Nenhum espaço ainda.{" "}
            <Link href={`/app/${workspaceId}/welcome`} className="font-medium text-brand hover:underline">
              Escolher uma metodologia
            </Link>
          </p>
        )}
      </div>

      <MembersSection workspaceId={workspace.id} currentUserId={session.user.id} canInvite={!isDemoEmail(session.user.email)} members={workspace.members} />
    </div>
  );
}
