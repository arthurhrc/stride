import { toast } from "@/components/ui/feedback";

const writes = { pending: 0, finished: 0 };

/** Permite à sincronização saber se uma gravação começou ou terminou no meio de uma leitura. */
export function getWriteState() {
  return { ...writes };
}

/**
 * Chama a API e devolve o JSON, ou null se falhar.
 * Quem chama só precisa tratar o sucesso: o erro já aparece como aviso na tela.
 */
export async function api<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown) {
  const isWrite = method !== "GET";
  if (isWrite) writes.pending += 1;
  try {
    const res = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 401) {
      // Fora de componente não há router; recarregar também descarta o estado da sessão antiga.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
      return null;
    }
    const data = await res.json().catch(() => null);
    toast(data?.error ?? "Não foi possível concluir a ação", "error");
  } catch {
    toast("Sem conexão com o servidor. Tente de novo.", "error");
  } finally {
    if (isWrite) {
      writes.pending -= 1;
      writes.finished += 1;
    }
  }
  return null;
}
