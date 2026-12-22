import { route } from "@/lib/api";

export const GET = route({}, async ({ user }) => {
  const { id, name, email, avatarColor } = user;
  const workspaces = user.workspaces.map((m) => ({ ...m.workspace, role: m.role }));
  return { id, name, email, avatarColor, workspaces };
});
