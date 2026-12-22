import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";
import { randomColor } from "@/lib/utils";
import { availableSlug } from "@/lib/workspace";

export const POST = route({ body: schemas.createWorkspace, status: 201 }, async ({ user, body }) =>
  prisma.workspace.create({
    data: {
      name: body.name,
      slug: await availableSlug(body.name),
      color: randomColor(),
      members: { create: { userId: user.id, role: "owner" } },
    },
  })
);
