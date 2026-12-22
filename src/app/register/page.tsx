import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Criar conta" };

export default async function RegisterPage() {
  const session = await getSession();
  // Quem está na demonstração ainda pode entrar ou criar a própria conta.
  if (session?.user.workspaces.length && !isDemoEmail(session.user.email)) redirect("/app");
  return <RegisterForm />;
}
