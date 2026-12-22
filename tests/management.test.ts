import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as deleteList } from "@/app/api/lists/[id]/route";
import { DELETE as deleteSpace, PATCH as patchSpace } from "@/app/api/spaces/[id]/route";
import { POST as createStatus } from "@/app/api/statuses/route";
import { DELETE as deleteStatus, PATCH as patchStatus } from "@/app/api/statuses/[id]/route";
import { POST as createWorkspace } from "@/app/api/workspaces/route";
import { POST as addMember } from "@/app/api/workspaces/[id]/members/route";
import { DELETE as removeMember } from "@/app/api/workspaces/[id]/members/[userId]/route";
import { prisma } from "@/lib/prisma";
import { type Account, createAccount, createTask, params, request, signIn } from "./helpers";

let mine: Account;
let other: Account;

beforeEach(async () => {
  mine = await createAccount("Ana");
  other = await createAccount("Bia");
  await signIn(mine.user.id);
});

const invite = (email: string, workspaceId = mine.workspace.id) =>
  addMember(request("POST", { email }), params({ id: workspaceId }));
const remove = (userId: string) =>
  removeMember(request("DELETE"), params({ id: mine.workspace.id, userId }));

describe("membros", () => {
  it("adiciona por e-mail, sem repetir", async () => {
    expect((await invite(other.user.email.toUpperCase())).status).toBe(201);
    expect((await invite(other.user.email)).status).toBe(409);
    expect((await invite("ninguem@teste.com")).status).toBe(404);
  });

  it("não expõe a senha de quem foi adicionado", async () => {
    expect(JSON.stringify(await (await invite(other.user.email)).json())).not.toContain("hash");
  });

  it("só o dono gerencia, mas qualquer pessoa pode sair", async () => {
    await invite(other.user.email);
    await signIn(other.user.id);
    expect((await invite("x@teste.com")).status).toBe(403);
    expect((await remove(mine.user.id)).status).toBe(403);
    expect((await remove(other.user.id)).status).toBe(200);
    expect((await invite("x@teste.com")).status).toBe(404);
  });

  it("tira a pessoa das tarefas ao removê-la", async () => {
    await invite(other.user.email);
    const task = await createTask(mine, { assigneeId: other.user.id });
    const elsewhere = await createTask(other, { assigneeId: other.user.id });
    await remove(other.user.id);
    const assignee = async (id: string) => (await prisma.task.findUnique({ where: { id } }))?.assigneeId;
    expect(await assignee(task.id)).toBeNull();
    expect(await assignee(elsewhere.id)).toBe(other.user.id);
  });

  it("não deixa o workspace sem dono", async () => {
    expect((await remove(mine.user.id)).status).toBe(409);
  });
});

describe("espaços", () => {
  it("altera só o que foi enviado", async () => {
    const res = await patchSpace(request("PATCH", { name: "Novo" }), params({ id: mine.space.id }));
    expect(await res.json()).toMatchObject({ name: "Novo", icon: "📁", methodologyType: "kanban" });
  });

  it("exclui o espaço com tarefas, só para o dono", async () => {
    await createTask(mine);
    await invite(other.user.email);
    await signIn(other.user.id);
    expect((await deleteSpace(request("DELETE"), params({ id: mine.space.id }))).status).toBe(403);
    await signIn(mine.user.id);
    expect((await deleteSpace(request("DELETE"), params({ id: mine.space.id }))).status).toBe(200);
    expect(await prisma.task.count()).toBe(0);
  });
});

describe("status e listas", () => {
  it("cria no fim e reposiciona", async () => {
    const body = { spaceId: mine.space.id, name: "Bloqueado", color: "#ef4444", type: "active" };
    const created = await (await createStatus(request("POST", body))).json();
    await patchStatus(request("PATCH", { beforeId: mine.done.id }), params({ id: created.id }));
    const names = await prisma.taskStatus.findMany({
      where: { spaceId: mine.space.id },
      orderBy: { order: "asc" },
    });
    expect(names.map((s) => s.name)).toEqual(["A fazer", "Bloqueado", "Concluído"]);
  });

  it("não exclui status ou lista em uso, nem o último", async () => {
    const task = await createTask(mine);
    const dropStatus = (id: string) => deleteStatus(request("DELETE"), params({ id }));
    const dropList = () => deleteList(request("DELETE"), params({ id: mine.list.id }));
    expect((await dropStatus(mine.todo.id)).status).toBe(409);
    expect((await dropList()).status).toBe(409);
    await prisma.task.delete({ where: { id: task.id } });
    expect((await dropStatus(mine.todo.id)).status).toBe(200);
    expect((await dropStatus(mine.done.id)).status).toBe(409);
    expect((await dropList()).status).toBe(409);
  });
});

it("cria um workspace e torna a pessoa dona", async () => {
  const workspace = await (await createWorkspace(request("POST", { name: "Ação" }))).json();
  expect(workspace.slug).toBe("acao");
  const membership = await prisma.workspaceMember.findFirst({ where: { workspaceId: workspace.id } });
  expect(membership).toMatchObject({ userId: mine.user.id, role: "owner" });
});
