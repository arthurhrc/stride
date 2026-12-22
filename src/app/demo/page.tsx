import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DemoStarter } from "./demo-starter";

export const metadata: Metadata = { title: "Demonstração", robots: { index: false } };

export default async function DemoPage() {
  const session = await getSession();
  if (session?.user.workspaces.length) redirect("/app");
  return <DemoStarter />;
}
