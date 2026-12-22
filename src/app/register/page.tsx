import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Criar conta" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.user.workspaces.length) redirect("/app");
  return <RegisterForm />;
}
