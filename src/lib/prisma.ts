import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// O banco suspende quando fica parado e leva alguns segundos para acordar.
// O padrão do Prisma desiste de abrir a transação em 2 segundos.
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

function createPrismaClient() {
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL!;
  const adapter = new PrismaPg(url);
  return new PrismaClient({ adapter, transactionOptions: TRANSACTION_OPTIONS });
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
