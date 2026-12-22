"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">Algo deu errado</h1>
      <p className="text-gray-600 dark:text-gray-300">Não foi possível carregar esta página.</p>
      <Button onClick={reset} className="mt-2">Tentar de novo</Button>
    </main>
  );
}
