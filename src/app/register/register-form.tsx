"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-violet-50 dark:from-gray-950 dark:to-gray-900 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-200">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Criar conta</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Comece grátis, sem cartão de crédito</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl bg-white dark:bg-gray-800 p-8 shadow-sm ring-1 ring-gray-100 dark:ring-gray-700">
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
          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Criando conta..." : "Criar conta grátis"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          Já tem conta?{" "}
          <Link href="/login" className="font-medium text-violet-600 hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
