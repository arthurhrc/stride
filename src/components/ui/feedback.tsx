"use client";

import { useSyncExternalStore } from "react";
import * as AlertDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type Kind = "success" | "error";
interface Toast {
  id: number;
  message: string;
  kind: Kind;
}
interface ConfirmOptions {
  title: string;
  description?: string;
  action: string;
  danger?: boolean;
}
interface State {
  toasts: Toast[];
  confirm: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null;
}

const EMPTY: State = { toasts: [], confirm: null };
let state = EMPTY;
let nextId = 0;
const listeners = new Set<() => void>();

function setState(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function dismiss(id: number) {
  setState({ toasts: state.toasts.filter((toast) => toast.id !== id) });
}

export function toast(message: string, kind: Kind = "success") {
  const id = nextId++;
  setState({ toasts: [...state.toasts.slice(-2), { id, message, kind }] });
  setTimeout(() => dismiss(id), kind === "error" ? 6000 : 3500);
}

/** Pede confirmação antes de uma ação que não dá para desfazer. */
export function confirmAction(options: ConfirmOptions) {
  return new Promise<boolean>((resolve) => setState({ confirm: { ...options, resolve } }));
}

/** Fica uma única vez no layout raiz e mostra avisos e confirmações. */
export function Feedback() {
  const { toasts, confirm } = useSyncExternalStore(subscribe, () => state, () => EMPTY);

  function answer(ok: boolean) {
    confirm?.resolve(ok);
    setState({ confirm: null });
  }

  return (
    <>
      <AlertDialog.Root open={!!confirm} onOpenChange={(open) => !open && answer(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-black/50" />
          <AlertDialog.Content
            role="alertdialog"
            aria-describedby={confirm?.description ? "confirm-description" : undefined}
            className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 shadow-2xl outline-none dark:bg-gray-900"
          >
            <AlertDialog.Title className="font-display text-xl font-bold text-gray-900 dark:text-gray-100">
              {confirm?.title}
            </AlertDialog.Title>
            {confirm?.description && (
              <p id="confirm-description" className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                {confirm.description}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => answer(false)}>Cancelar</Button>
              <Button variant={confirm?.danger ? "danger" : "default"} onClick={() => answer(true)}>
                {confirm?.action}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-center gap-2 sm:left-auto sm:items-end">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={cn(
              "pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg",
              item.kind === "error" ? "bg-red-600" : "bg-gray-900 dark:bg-gray-700"
            )}
          >
            <span className="flex-1">{item.message}</span>
            <button onClick={() => dismiss(item.id)} aria-label="Fechar aviso" className="opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
