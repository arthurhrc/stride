import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ApiError, errorResponse, readBody } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import * as schemas from "@/lib/schemas";
import { defaultSpaceContent } from "@/lib/space-defaults";
import { randomColor } from "@/lib/utils";
import { availableSlug } from "@/lib/workspace";

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, workspaceName } = await readBody(req, schemas.register);

    if (isDemoEmail(email)) throw new ApiError(400, "Use um e-mail válido");
    if (await prisma.user.findUnique({ where: { email } })) {
      throw new ApiError(409, "E-mail já cadastrado");
    }

    const hashed = await bcrypt.hash(password, 12);
    const slug = await availableSlug(workspaceName);

    // A criação aninhada roda em uma única transação.
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        avatarColor: randomColor(),
        workspaces: {
          create: {
            role: "owner",
            workspace: {
              create: {
                name: workspaceName,
                slug,
                color: randomColor(),
                spaces: { create: { name: "Geral", icon: "🚀", ...defaultSpaceContent } },
              },
            },
          },
        },
      },
    });

    return await startSession(
      NextResponse.json({
        user: { id: user.id, name: user.name, email: user.email },
        workspaceSlug: slug,
      }),
      user.id
    );
  } catch (error) {
    return errorResponse(error);
  }
}
