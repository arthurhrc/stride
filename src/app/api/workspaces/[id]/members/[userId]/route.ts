import { requireMembership, requireOwner } from "@/lib/access";
import { ApiError, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/** Remove alguém do workspace. Cada pessoa também pode sair por conta própria. */
export const DELETE = route({}, async ({ user, params }) => {
  const { id: workspaceId, userId } = params;
  if (userId !== user.id) await requireOwner(user.id, workspaceId);

  const membership = await requireMembership(userId, workspaceId);
  if (membership.role === "owner") {
    const owners = await prisma.workspaceMember.count({ where: { workspaceId, role: "owner" } });
    if (owners === 1) throw new ApiError(409, "O workspace precisa de pelo menos um dono");
  }

  const space = { workspaceId };
  await prisma.$transaction([
    prisma.task.updateMany({ where: { assigneeId: userId, list: { space } }, data: { assigneeId: null } }),
    prisma.objective.updateMany({ where: { ownerId: userId, space }, data: { ownerId: null } }),
    prisma.workspaceMember.delete({ where: { id: membership.id } }),
  ]);
  return { ok: true };
});
