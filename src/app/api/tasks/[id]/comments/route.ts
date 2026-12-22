import { requireTask } from "@/lib/access";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { userSummary } from "@/lib/queries";
import * as schemas from "@/lib/schemas";

export const POST = route({ body: schemas.createComment, status: 201 }, async ({ user, params, body }) => {
  const { id: taskId } = await requireTask(user.id, params.id);
  return prisma.taskComment.create({
    data: { content: body.content, taskId, userId: user.id },
    include: { user: userSummary },
  });
});
