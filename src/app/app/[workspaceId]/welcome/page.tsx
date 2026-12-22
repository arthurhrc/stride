import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { METHODOLOGIES } from "@/lib/methodologies";
import { prisma } from "@/lib/prisma";
import { MenuButton } from "../workspace-shell";

export const metadata: Metadata = { title: "Primeiro espaço" };

interface Props {
  params: Promise<{ workspaceId: string }>;
}

export default async function WelcomePage({ params }: Props) {
  const { workspaceId } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const workspace = await prisma.workspace.findFirst({
    where: { slug: workspaceId, members: { some: { userId: session.user.id } } },
  });
  if (!workspace) notFound();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-12">
        <MenuButton />
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Como seu time trabalha?</h1>
        <p className="mb-8 mt-3 max-w-xl text-lg text-gray-600 dark:text-gray-300">
          Escolha um método para criar o primeiro espaço de {workspace.name}. Dá para trocar depois sem perder nada.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {METHODOLOGIES.map(({ type, label, desc, surface }) => (
            <Link
              key={type}
              href={`/app/${workspaceId}?openCreate=true&methodology=${type}`}
              className={`flex min-h-32 flex-col justify-between gap-4 rounded-3xl p-5 transition-transform hover:-translate-y-0.5 sm:last:col-span-2 ${surface}`}
            >
              <span className="font-display text-2xl font-bold">{label}</span>
              <span className="font-medium">{desc}</span>
            </Link>
          ))}
        </div>
        <Link href={`/app/${workspaceId}`} className="mt-6 inline-flex min-h-11 items-center font-semibold text-brand underline">
          Ir direto para o workspace
        </Link>
      </div>
    </div>
  );
}
