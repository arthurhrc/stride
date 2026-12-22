import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="text-gray-600 dark:text-gray-300">O endereço mudou ou você não participa deste workspace.</p>
      <Link href="/app" className="mt-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700">
        Ir para o Stride
      </Link>
    </main>
  );
}
