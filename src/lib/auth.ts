import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "stride_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      user: {
        include: {
          workspaces: { include: { workspace: true }, orderBy: { joinedAt: "asc" } },
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.session.deleteMany({ where: { token } });
    return null;
  }

  return session;
}

/** Cria a sessão e grava o cookie na resposta. */
export async function startSession(res: NextResponse, userId: string, durationMs = SESSION_DURATION_MS) {
  const token = crypto.randomUUID() + "-" + Date.now().toString(36);
  const expiresAt = new Date(Date.now() + durationMs);
  await prisma.session.create({ data: { userId, token, expiresAt } });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return res;
}
