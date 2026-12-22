"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";

/** A criação parte do navegador para robôs que só leem a página não gerarem demonstrações. */
export function DemoStarter() {
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  async function start() {
    setFailed(false);
    if (await api("POST", "demo")) {
      // Navegação completa: o servidor precisa ler o cookie recém-criado.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/app");
    } else {
      setFailed(true);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start();
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">{failed ? "Não deu para abrir a demonstração" : "Preparando seu quadro"}</h1>
      <p className="max-w-sm text-gray-600 dark:text-gray-300" role="status">
        {failed ? "Tente de novo ou crie uma conta." : "Um workspace só seu, com exemplos das cinco metodologias."}
      </p>
      {failed && (
        <div className="flex gap-2">
          <Button onClick={start}>Tentar de novo</Button>
          <Link href="/register" className="flex h-9 items-center px-3 text-sm font-medium underline">Criar conta</Link>
        </div>
      )}
    </main>
  );
}
