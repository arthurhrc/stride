import Link from "next/link";
import { LiveBoard } from "@/components/landing/live-board";
import { Logo } from "@/components/ui/logo";

const DECISIONS = [
  {
    title: "A tela não espera o servidor",
    text: "Ao soltar uma tarefa, ela muda de lugar na hora. Se o servidor recusar, volta sozinha para a posição anterior e o motivo aparece na tela.",
  },
  {
    title: "Um workspace não enxerga o outro",
    text: "Toda leitura e escrita confere se a pessoa participa daquele workspace. Quem não participa recebe a mesma resposta de um registro que não existe.",
  },
  {
    title: "Testado com banco de verdade",
    text: "Os testes rodam em um PostgreSQL criado do zero pelas migrações, e cobrem permissões, ordem das tarefas e encerramento de sprint.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:px-6">
        <div className="mr-auto flex items-center gap-3">
          <Logo />
          <a href="https://arthurcarvalho.dev" className="hidden min-h-11 items-center text-sm text-gray-600 hover:underline dark:text-gray-300 sm:flex">por Arthur Carvalho</a>
        </div>
        <Link href="/login" className="flex min-h-11 items-center rounded-full px-4 font-semibold hover:bg-gray-100 dark:hover:bg-gray-800">Entrar</Link>
        <Link href="/register" className="flex min-h-11 items-center rounded-full bg-brand px-5 font-bold text-brand-fg hover:bg-brand/85">Criar conta</Link>
      </header>

      <main>
        <LiveBoard />

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <h2 className="mb-6 text-3xl font-bold sm:text-4xl">Como foi feito</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {DECISIONS.map(({ title, text }) => (
              <div key={title}>
                <h3 className="font-display text-xl font-bold">{title}</h3>
                <p className="mt-2 text-gray-600 dark:text-gray-300">{text}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-gray-600 dark:text-gray-300">
            Next.js, TypeScript, Prisma e PostgreSQL.{" "}
            <a href="https://github.com/arthurhrc/stride" className="font-semibold text-brand underline">Ver o código no GitHub</a>
          </p>
        </section>
      </main>

      <footer className="border-t border-gray-100 dark:border-gray-800">
        <p className="mx-auto max-w-6xl px-4 py-8 text-sm text-gray-600 dark:text-gray-300 sm:px-6">
          Projeto de{" "}
          <a href="https://arthurcarvalho.dev" className="font-semibold text-brand underline">Arthur Carvalho</a>
        </p>
      </footer>
    </div>
  );
}
