import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as cleanup } from "@/app/api/demo/cleanup/route";
import { POST as startDemo } from "@/app/api/demo/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as addMember } from "@/app/api/workspaces/[id]/members/route";
import { createDemo, removeExpiredDemos } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { createAccount, createTask, params, request, signIn } from "./helpers";

vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => unknown) => task(),
}));

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
let real: Awaited<ReturnType<typeof createAccount>>;

beforeEach(async () => {
  real = await createAccount("Ana");
  await createTask(real);
});

describe("demonstração", () => {
  it("abre uma sessão com um workspace próprio e completo", async () => {
    const res = await startDemo(request("POST"));
    expect(res.status).toBe(201);
    expect(res.cookies.get("stride_session")).toBeDefined();
    const workspace = await prisma.workspace.findFirstOrThrow({
      where: { slug: { startsWith: "demo-" } },
      include: { spaces: { orderBy: { createdAt: "asc" } }, members: true },
    });
    expect(workspace.spaces.map((s) => s.methodologyType)).toEqual(["kanban", "scrum", "okr", "canvas", "retro"]);
    expect(workspace.members).toHaveLength(3);
  });

  it("apaga só demonstrações vencidas", async () => {
    await createDemo("1.1.1.1");
    expect(await removeExpiredDemos()).toBe(0);
    expect(await removeExpiredDemos(Date.now() + TWO_DAYS)).toBe(1);

    expect(await prisma.workspace.findMany({ select: { id: true } })).toEqual([{ id: real.workspace.id }]);
    expect(await prisma.user.findMany({ select: { id: true } })).toEqual([{ id: real.user.id }]);
    expect(await prisma.task.count()).toBe(1);
  });

  it("a limpeza agendada alcança também quem foi removido do workspace", async () => {
    await createDemo("1.1.1.1");
    const guest = await prisma.workspaceMember.findFirstOrThrow({
      where: { role: "member", user: { retroCards: { some: {} } } },
    });
    await prisma.workspaceMember.delete({ where: { id: guest.id } });
    const old = new Date(Date.now() - TWO_DAYS);
    await prisma.workspace.updateMany({ where: { slug: { startsWith: "demo-" } }, data: { createdAt: old } });
    await prisma.user.updateMany({ where: { id: { not: real.user.id } }, data: { createdAt: old } });

    expect(await (await cleanup()).json()).toEqual({ removed: 1 });
    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.session.count()).toBe(0);
  });

  it("limita a criação por visitante, sem afetar os outros", async () => {
    for (let i = 0; i < 8; i++) await createDemo("2.2.2.2");
    await expect(createDemo("2.2.2.2")).rejects.toMatchObject({ status: 429 });
    await expect(createDemo("3.3.3.3")).resolves.toBeTypeOf("string");
    // O IP não fica guardado.
    const users = await prisma.user.findMany({ select: { email: true } });
    expect(users.some((user) => user.email.includes("2.2.2.2"))).toBe(false);
  });

  it("preserva um workspace que tenha alguém real", async () => {
    await createDemo("1.1.1.1");
    const demo = await prisma.workspace.findFirstOrThrow({ where: { slug: { startsWith: "demo-" } } });
    await prisma.workspaceMember.create({ data: { userId: real.user.id, workspaceId: demo.id } });
    expect(await removeExpiredDemos(Date.now() + TWO_DAYS)).toBe(0);
    expect(await prisma.workspace.count()).toBe(2);
  });

  it("não se mistura com contas reais", async () => {
    await signIn(await createDemo("1.1.1.1"));
    const demo = await prisma.workspace.findFirstOrThrow({ where: { slug: { startsWith: "demo-" } } });
    const res = await addMember(request("POST", { email: real.user.email }), params({ id: demo.id }));
    expect(res.status).toBe(403);

    const form = { name: "Falso", email: "x@demo.invalid", password: "segredo1", workspaceName: "Falso" };
    expect((await register(request("POST", form))).status).toBe(400);
  });
});
