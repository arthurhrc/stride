import { beforeEach, describe, expect, it } from "vitest";
import { GET as getSpace } from "@/app/api/spaces/[id]/route";
import { prisma } from "@/lib/prisma";
import { type Account, createAccount, createTask, params, request, signIn } from "./helpers";

let mine: Account;

beforeEach(async () => {
  mine = await createAccount("Ana");
  await signIn(mine.user.id);
});

function read(id: string, etag?: string) {
  const req = request("GET");
  if (etag) req.headers.set("If-None-Match", etag);
  return getSpace(req, params({ id }));
}

describe("sincronização do espaço", () => {
  it("responde 304 enquanto nada muda", async () => {
    await createTask(mine);
    const first = await read(mine.space.id);
    expect(first.status).toBe(200);
    expect((await first.json()).lists[0].tasks).toHaveLength(1);
    const etag = first.headers.get("ETag")!;
    expect((await read(mine.space.id, etag)).status).toBe(304);
    expect((await read(mine.space.id, `W/${etag}`)).status).toBe(304);
  });

  it("percebe mudança em qualquer parte do espaço", async () => {
    const task = await createTask(mine);
    const spaceId = mine.space.id;
    const objective = await prisma.objective.create({ data: { title: "O", spaceId } });
    const changes: [string, () => Promise<unknown>][] = [
      ["tarefa", () => prisma.task.update({ where: { id: task.id }, data: { title: "Outro" } })],
      ["comentário", () => prisma.taskComment.create({ data: { content: "x", taskId: task.id, userId: mine.user.id } })],
      ["status", () => prisma.taskStatus.update({ where: { id: mine.done.id }, data: { color: "#000000" } })],
      ["lista", () => prisma.taskList.create({ data: { name: "Nova", spaceId } })],
      ["sprint", () => prisma.sprint.create({ data: { name: "S", spaceId } })],
      ["objetivo", () => prisma.objective.update({ where: { id: objective.id }, data: { status: "done" } })],
      ["resultado", () => prisma.keyResult.create({ data: { title: "KR", objectiveId: objective.id } })],
      ["canvas", () => prisma.canvasCard.create({ data: { content: "x", block: "revenue", spaceId } })],
      ["retro", () => prisma.retroCard.create({ data: { content: "x", column: "start", authorId: mine.user.id, spaceId } })],
      ["espaço", () => prisma.space.update({ where: { id: spaceId }, data: { name: "Outro" } })],
      ["exclusão", () => prisma.task.delete({ where: { id: task.id } })],
    ];
    let etag = (await read(spaceId)).headers.get("ETag")!;
    for (const [name, change] of changes) {
      await change();
      const res = await read(spaceId, etag);
      expect(res.status, name).toBe(200);
      etag = res.headers.get("ETag")!;
    }
  });

  it("não revela o espaço para quem é de fora", async () => {
    const other = await createAccount("Bia");
    expect((await read(other.space.id)).status).toBe(404);
  });
});
