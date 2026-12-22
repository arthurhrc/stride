import { requireOwner } from "@/lib/access";
import { ApiError, route } from "@/lib/api";
import { isDemoEmail } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { userSummary } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.addMember, status: 201 }, async ({ user, params, body }) => {
  const { workspaceId } = await requireOwner(user.id, params.id);

  // Demonstrações são apagadas sozinhas, então não se misturam com contas reais.
  if (isDemoEmail(user.email)) throw new ApiError(403, "Crie uma conta para adicionar pessoas");

  const invited = await prisma.user.findUnique({ where: { email: body.email } });
  if (!invited || isDemoEmail(invited.email)) throw new ApiError(404, "Ninguém com esse e-mail tem conta no Stride. Peça para a pessoa se cadastrar primeiro.");

  const key = { userId: invited.id, workspaceId };
  if (await prisma.workspaceMember.findUnique({ where: { userId_workspaceId: key } })) {
    throw new ApiError(409, "Essa pessoa já participa do workspace");
  }
  return prisma.workspaceMember.create({ data: key, include: { user: userSummary } });
});
