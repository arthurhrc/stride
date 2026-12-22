import { beforeEach, describe, expect, it, vi } from "vitest";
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
    await createDemo();
    expect(await removeExpiredDemos()).toBe(0);
    expect(await removeExpiredDemos(Date.now() + TWO_DAYS)).toBe(1);

    expect(await prisma.workspace.findMany({ select: { id: true } })).toEqual([{ id: real.workspace.id }]);
    expect(await prisma.user.findMany({ select: { id: true } })).toEqual([{ id: real.user.id }]);
    expect(await prisma.task.count()).toBe(1);
  });

  it("preserva um workspace que tenha alguém real", async () => {
    await createDemo();
    const demo = await prisma.workspace.findFirstOrThrow({ where: { slug: { startsWith: "demo-" } } });
    await prisma.workspaceMember.create({ data: { userId: real.user.id, workspaceId: demo.id } });
    expect(await removeExpiredDemos(Date.now() + TWO_DAYS)).toBe(0);
    expect(await prisma.workspace.count()).toBe(2);
  });

  it("não se mistura com contas reais", async () => {
    await signIn(await createDemo());
    const demo = await prisma.workspace.findFirstOrThrow({ where: { slug: { startsWith: "demo-" } } });
    const res = await addMember(request("POST", { email: real.user.email }), params({ id: demo.id }));
    expect(res.status).toBe(403);

    const form = { name: "Falso", email: "x@demo.invalid", password: "segredo1", workspaceName: "Falso" };
    expect((await register(request("POST", form))).status).toBe(400);
  });
});
