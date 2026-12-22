import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  const session = await getSession();
  // Quem está na demonstração ainda pode entrar ou criar a própria conta.
  if (session?.user.workspaces.length && !isDemoEmail(session.user.email)) redirect("/app");
  return <LoginForm />;
}
