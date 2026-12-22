import { PrismaClient } from "../src/generated/prisma/client";
import { fillDemoWorkspace } from "../src/lib/demo-content";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
dotenv.config();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL!;
const prisma = new PrismaClient({ adapter: new PrismaPg(connectionString), transactionOptions: { maxWait: 10_000 } });

// O seed apaga tudo antes de popular. Fora do localhost só roda com confirmação explícita.
function assertSafeTarget() {
  const { hostname } = new URL(connectionString);
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  if (!isLocal && process.env.SEED_ALLOW_REMOTE !== "true") {
    throw new Error(
      `O seed apaga todos os dados e o banco configurado é remoto (${hostname}). Para continuar, use SEED_ALLOW_REMOTE=true.`
    );
  }
}

async function main() {
  assertSafeTarget();
  console.log("🌱 Iniciando seed...");

  await prisma.retroCard.deleteMany();
  await prisma.canvasCard.deleteMany();
  await prisma.keyResult.deleteMany();
  await prisma.objective.deleteMany();
  await prisma.taskComment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.sprint.deleteMany();
  await prisma.taskList.deleteMany();
  await prisma.taskStatus.deleteMany();
  await prisma.space.deleteMany();
  await prisma.workspaceMember.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const hash = await bcrypt.hash("demo123", 12);

  const arthur = await prisma.user.create({
    data: { name: "Arthur Carvalho", email: "arthur@demo.com", password: hash, avatarColor: "#6366f1" },
  });

  const workspace = await prisma.workspace.create({
    data: { name: "Portfólio", slug: "portfolio", color: "#6d5ae6" },
  });

  await prisma.workspaceMember.create({
    data: { userId: arthur.id, workspaceId: workspace.id, role: "owner" },
  });

  await fillDemoWorkspace(prisma, workspace.id, { owner: arthur.id, design: arthur.id, dev: arthur.id });

  console.log("✅ Seed concluído!");
  console.log("📧 arthur@demo.com / demo123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
