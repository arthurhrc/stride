"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", workspaceName: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(`/app/${data.workspaceSlug}/welcome`);
        return;
      }
      setError(data.error || "Erro ao criar conta");
    } catch {
      setError("Sem conexão com o servidor. Tente de novo.");
    }
    setLoading(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4 bg-okr">
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <Logo />
          <h1 className="mt-6 text-4xl font-black tracking-tight">Criar conta</h1>
          <p className="mt-1 font-medium">Grátis e sem cartão de crédito.</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl bg-white p-6 dark:bg-gray-900 sm:p-8">
          {error && <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium text-gray-700 dark:text-gray-200">Nome</label>
            <Input id="name" autoComplete="name" placeholder="Seu nome" value={form.name} onChange={set("name")} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-200">E-mail</label>
            <Input id="email" autoComplete="email" type="email" placeholder="seu@email.com" value={form.email} onChange={set("email")} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-200">Senha</label>
            <Input id="password" autoComplete="new-password" type="password" minLength={6} placeholder="Mínimo 6 caracteres" value={form.password} onChange={set("password")} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="workspace" className="text-sm font-medium text-gray-700 dark:text-gray-200">Nome do workspace</label>
            <Input id="workspace" autoComplete="organization" placeholder="Minha Empresa" value={form.workspaceName} onChange={set("workspaceName")} required />
          </div>
          <Button type="submit" disabled={loading} size="lg" className="mt-2 w-full">
            {loading ? "Criando conta..." : "Criar conta"}
          </Button>
        </form>

        <p className="mt-5 text-center font-medium">
          Já tem conta?{" "}
          <Link href="/login" className="font-bold underline">
            Entrar
          </Link>
        </p>
      </div>
    </main>
  );
}
