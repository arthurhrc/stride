"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/app");
        return;
      }
      setError(data.error || "Erro ao entrar");
    } catch {
      setError("Sem conexão com o servidor. Tente de novo.");
    }
    setLoading(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4 bg-kanban">
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <Logo />
          <h1 className="mt-6 text-4xl font-black tracking-tight">Entrar</h1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl bg-white p-6 dark:bg-gray-900 sm:p-8">
          {error && <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-200">E-mail</label>
            <Input id="email" autoComplete="email" type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-200">Senha</label>
            <Input id="password" autoComplete="current-password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" disabled={loading} size="lg" className="mt-2 w-full">
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </form>

        <p className="mt-5 text-center font-medium">
          Não tem conta?{" "}
          <Link href="/register" className="font-bold underline">
            Criar conta
          </Link>
        </p>
      </div>
    </main>
  );
}
