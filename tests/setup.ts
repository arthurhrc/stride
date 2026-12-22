import { afterAll, beforeEach, vi } from "vitest";
import { getTestDatabaseUrl } from "./test-database";

const url = getTestDatabaseUrl();
process.env.DATABASE_URL = url;
process.env.DIRECT_URL = url;

const jar = vi.hoisted(() => ({ token: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "stride_session" && jar.token ? { name, value: jar.token } : undefined,
  }),
}));

export function setSessionToken(token: string | undefined) {
  jar.token = token;
}

beforeEach(async () => {
  jar.token = undefined;
  const { prisma } = await import("@/lib/prisma");
  await prisma.$executeRawUnsafe('TRUNCATE "stride"."User", "stride"."Workspace" CASCADE');
});

afterAll(async () => {
  const { prisma } = await import("@/lib/prisma");
  await prisma.$disconnect();
});
