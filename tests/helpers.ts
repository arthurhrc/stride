import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionToken } from "./setup";

let sequence = 0;

/** Cria um usuário dono de um workspace com um espaço, dois status e uma lista. */
export async function createAccount(name = "Pessoa") {
  const n = ++sequence;
  const user = await prisma.user.create({
    data: { name, email: `pessoa${n}@teste.com`, password: "hash" },
  });
  const workspace = await prisma.workspace.create({
    data: {
      name: `Workspace ${n}`,
      slug: `workspace-${n}`,
      members: { create: { userId: user.id, role: "owner" } },
    },
  });
  const space = await prisma.space.create({ data: { name: "Geral", workspaceId: workspace.id } });
  const todo = await prisma.taskStatus.create({
    data: { name: "A fazer", color: "#94a3b8", order: 0, type: "not_started", spaceId: space.id },
  });
  const done = await prisma.taskStatus.create({
    data: { name: "Concluído", color: "#22c55e", order: 1, type: "done", spaceId: space.id },
  });
  const list = await prisma.taskList.create({ data: { name: "Backlog", spaceId: space.id } });
  return { user, workspace, space, todo, done, list };
}

export type Account = Awaited<ReturnType<typeof createAccount>>;

export async function signIn(userId: string) {
  const token = `token-${++sequence}`;
  await prisma.session.create({
    data: { userId, token, expiresAt: new Date(Date.now() + 60_000) },
  });
  setSessionToken(token);
}

export function createTask(account: Account, data: Record<string, unknown> = {}) {
  return prisma.task.create({
    data: {
      title: "Tarefa",
      listId: account.list.id,
      statusId: account.todo.id,
      creatorId: account.user.id,
      ...data,
    },
  });
}

export function request(method: string, body?: unknown, path = "/api/teste") {
  return new NextRequest(`http://localhost${path}`, {
    method,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

export function params<T extends Record<string, string>>(value: T) {
  return { params: Promise.resolve(value) };
}
