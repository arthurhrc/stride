"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sidebar, type SidebarProps } from "@/components/sidebar/sidebar";

const OpenSidebarContext = createContext<() => void>(() => {});

/** Abre a navegação no celular. Toda página do workspace precisa ter um. */
export function MenuButton() {
  const openSidebar = useContext(OpenSidebarContext);
  return (
    <button
      onClick={openSidebar}
      aria-label="Abrir menu"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
    >
      <Menu className="h-5 w-5" />
    </button>
  );
}

type Props = Omit<SidebarProps, "onNavigate"> & { isDemo: boolean; children: React.ReactNode };

export function WorkspaceShell({ children, isDemo, ...sidebar }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <OpenSidebarContext.Provider value={() => setMobileOpen(true)}>
      <div className="flex h-dvh flex-col">
      {isDemo && (
        <p className="bg-gray-900 px-4 py-2 text-center text-sm text-white dark:bg-black">
          Demonstração só sua, apagada em 24 horas.{" "}
          <Link href="/register" className="font-semibold underline">Criar conta</Link>
        </p>
      )}
      <div className="flex min-h-0 flex-1 overflow-hidden bg-white dark:bg-gray-900">
        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setMobileOpen(false)} />
        )}
        <div
          className={cn(
            "fixed inset-y-0 left-0 z-50 transition-[translate,visibility] duration-200 md:visible md:static md:translate-x-0",
            mobileOpen ? "translate-x-0" : "invisible -translate-x-full"
          )}
        >
          <Sidebar {...sidebar} onNavigate={() => setMobileOpen(false)} />
        </div>
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
      </div>
    </OpenSidebarContext.Provider>
  );
}
