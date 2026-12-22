import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ApiError, errorResponse, readBody } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isRateLimited } from "@/lib/rate-limit";
import * as schemas from "@/lib/schemas";

// Comparado quando o e-mail não existe, para o tempo de resposta não revelar quem tem conta.
const DUMMY_HASH = bcrypt.hashSync("senha-inexistente", 12);

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await readBody(req, schemas.login);
    const normalized = email.toLowerCase();

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    if (isRateLimited(`login:${ip}:${normalized}`, 10, 15 * 60 * 1000)) {
      throw new ApiError(429, "Muitas tentativas. Aguarde alguns minutos e tente de novo.");
    }

    // Contas antigas podem ter sido gravadas com maiúsculas no e-mail.
    const user =
      (await prisma.user.findUnique({ where: { email } })) ??
      (await prisma.user.findUnique({ where: { email: normalized } }));

    const matches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
    if (!user || !matches) throw new ApiError(401, "E-mail ou senha incorretos");

    return await startSession(
      NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }),
      user.id
    );
  } catch (error) {
    return errorResponse(error);
  }
}
