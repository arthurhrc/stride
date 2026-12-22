import { describe, expect, it } from "vitest";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as register } from "@/app/api/auth/register/route";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAccount, request, signIn } from "./helpers";
import { setSessionToken } from "./setup";

describe("sessão", () => {
  it("responde 401 sem cookie", async () => {
    expect((await me(request("GET"))).status).toBe(401);
  });

  it("devolve a pessoa autenticada", async () => {
    const account = await createAccount("Ana");
    await signIn(account.user.id);
    expect(await (await me(request("GET"))).json()).toMatchObject({ id: account.user.id, name: "Ana" });
  });

  it("descarta sessões expiradas", async () => {
    const account = await createAccount();
    await prisma.session.create({
      data: { userId: account.user.id, token: "vencida", expiresAt: new Date(Date.now() - 1000) },
    });
    setSessionToken("vencida");
    expect(await getSession()).toBeNull();
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("cadastro", () => {
  const form = { name: "Ana", email: "ana@teste.com", password: "segredo1", workspaceName: "Ação" };

  it("cria usuário, workspace e espaço inicial", async () => {
    const res = await register(request("POST", form));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ workspaceSlug: "acao" });
    expect(res.cookies.get("stride_session")?.httpOnly).toBe(true);
    expect(await prisma.taskStatus.count()).toBe(4);
  });

  it("recusa e-mail já cadastrado", async () => {
    await register(request("POST", form));
    expect((await register(request("POST", form))).status).toBe(409);
  });
});
