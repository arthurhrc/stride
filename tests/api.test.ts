import { beforeEach, describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as createKeyResult } from "@/app/api/key-results/route";
import { POST as createObjective } from "@/app/api/objectives/route";
import { DELETE as deleteRetro, PATCH as patchRetro } from "@/app/api/retro-cards/[id]/route";
import { PATCH as patchSprint } from "@/app/api/sprints/[id]/route";
import { POST as createTaskRoute } from "@/app/api/tasks/route";
import { DELETE as deleteTask, PATCH as patchTask } from "@/app/api/tasks/[id]/route";
import { POST as moveTask } from "@/app/api/tasks/[id]/move/route";
import { prisma } from "@/lib/prisma";
import { type Account, createAccount, createTask, params, request, signIn } from "./helpers";

let mine: Account;
let other: Account;

beforeEach(async () => {
  mine = await createAccount("Ana");
  other = await createAccount("Bia");
  await signIn(mine.user.id);
});

describe("isolamento entre workspaces", () => {
  it("esconde tarefas de outro workspace", async () => {
    const task = await createTask(other);
    const context = params({ id: task.id });
    expect((await patchTask(request("PATCH", { title: "x" }), context)).status).toBe(404);
    expect((await deleteTask(request("DELETE"), context)).status).toBe(404);
    expect(await prisma.task.count()).toBe(1);
  });

  it.each([
    ["responsável", () => ({ assigneeId: other.user.id })],
    ["lista", () => ({ listId: other.list.id })],
    ["status", () => ({ statusId: other.todo.id })],
  ])("recusa %s de outro workspace", async (_, change) => {
    const task = await createTask(mine);
    const res = await patchTask(request("PATCH", change()), params({ id: task.id }));
    expect(res.status).toBe(400);
  });

  it("recusa sprint de outro espaço", async () => {
    const sprint = await prisma.sprint.create({ data: { name: "S", spaceId: other.space.id } });
    const task = await createTask(mine);
    const res = await patchTask(request("PATCH", { sprintId: sprint.id }), params({ id: task.id }));
    expect(res.status).toBe(400);
  });

  it("recusa responsável de fora ao criar tarefa ou objetivo", async () => {
    const task = { title: "x", listId: mine.list.id, statusId: mine.todo.id, assigneeId: other.user.id };
    expect((await createTaskRoute(request("POST", task))).status).toBe(400);
    const objective = { title: "x", spaceId: mine.space.id, ownerId: other.user.id };
    expect((await createObjective(request("POST", objective))).status).toBe(400);
  });
});

describe("validação", () => {
  it("responde 400 para JSON ou data inválida", async () => {
    const task = await createTask(mine);
    const context = params({ id: task.id });
    expect((await patchTask(request("PATCH", "{quebrado"), context)).status).toBe(400);
    expect((await patchTask(request("PATCH", { dueDate: "ontem" }), context)).status).toBe(400);
  });

  it("guarda o prazo no dia escolhido e permite limpar", async () => {
    const task = await createTask(mine);
    const context = params({ id: task.id });
    const res = await patchTask(request("PATCH", { dueDate: "2026-03-10" }), context);
    expect((await res.json()).dueDate).toBe("2026-03-10T00:00:00.000Z");
    expect((await (await patchTask(request("PATCH", { dueDate: null }), context)).json()).dueDate).toBeNull();
  });

  it("recusa meta zero em resultado-chave", async () => {
    const objective = await prisma.objective.create({ data: { title: "O", spaceId: mine.space.id } });
    const body = { objectiveId: objective.id, title: "KR", target: 0 };
    expect((await createKeyResult(request("POST", body))).status).toBe(400);
  });
});

describe("ordem no quadro", () => {
  const column = async (statusId: string) =>
    (await prisma.task.findMany({ where: { statusId }, orderBy: { order: "asc" } })).map((t) => t.title);

  it("reordena dentro da coluna e entre colunas", async () => {
    const [a, , c] = [
      await createTask(mine, { title: "a", order: 0 }),
      await createTask(mine, { title: "b", order: 1 }),
      await createTask(mine, { title: "c", order: 2 }),
    ];
    const move = (id: string, statusId: string, beforeId: string | null) =>
      moveTask(request("POST", { statusId, beforeId }), params({ id }));

    expect((await move(c.id, mine.todo.id, a.id)).status).toBe(200);
    expect(await column(mine.todo.id)).toEqual(["c", "a", "b"]);

    await move(a.id, mine.done.id, null);
    expect(await column(mine.todo.id)).toEqual(["c", "b"]);
    expect(await column(mine.done.id)).toEqual(["a"]);
  });
});

describe("sprints", () => {
  it("devolve ao backlog o que não foi concluído", async () => {
    const sprint = await prisma.sprint.create({
      data: { name: "S1", status: "active", spaceId: mine.space.id },
    });
    const open = await createTask(mine, { sprintId: sprint.id });
    const done = await createTask(mine, { sprintId: sprint.id, statusId: mine.done.id });

    await patchSprint(request("PATCH", { status: "completed" }), params({ id: sprint.id }));

    const sprintOf = async (id: string) => (await prisma.task.findUnique({ where: { id } }))?.sprintId;
    expect(await sprintOf(open.id)).toBeNull();
    expect(await sprintOf(done.id)).toBe(sprint.id);
  });

  it("mantém um único sprint ativo", async () => {
    const [first, second] = await Promise.all(
      ["active", "planning"].map((status) =>
        prisma.sprint.create({ data: { name: status, status, spaceId: mine.space.id } })
      )
    );
    await patchSprint(request("PATCH", { status: "active" }), params({ id: second.id }));
    expect((await prisma.sprint.findUnique({ where: { id: first.id } }))?.status).toBe("planning");
  });
});

describe("retrospectiva", () => {
  it("conta votos simultâneos e protege cards de outras pessoas", async () => {
    await prisma.workspaceMember.create({
      data: { userId: other.user.id, workspaceId: mine.workspace.id },
    });
    const card = await prisma.retroCard.create({
      data: { content: "x", column: "start", authorId: other.user.id, spaceId: mine.space.id },
    });
    const context = params({ id: card.id });

    await Promise.all([1, 2, 3].map(() => patchRetro(request("PATCH", { vote: true }), context)));
    expect((await prisma.retroCard.findUnique({ where: { id: card.id } }))?.votes).toBe(3);

    expect((await patchRetro(request("PATCH", { content: "y" }), context)).status).toBe(403);
    expect((await deleteRetro(request("DELETE"), context)).status).toBe(403);
  });
});

describe("login", () => {
  it("bloqueia tentativas repetidas", async () => {
    const attempt = () =>
      login(request("POST", { email: "alvo@teste.com", password: "errada" })).then((r) => r.status);
    for (let i = 0; i < 10; i++) expect(await attempt()).toBe(401);
    expect(await attempt()).toBe(429);
  }, 20_000);
});
