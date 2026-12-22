// Prazos são dias do calendário, gravados à meia-noite UTC. Exibir no fuso local
// mostraria o dia anterior no Brasil, então a leitura também é em UTC.
const dayFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });

// Fuso fixo para servidor e navegador concordarem sobre qual é o dia de hoje.
const todayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

export function formatDay(date: string) {
  return dayFormat.format(new Date(date));
}

/** Formato aceito por <input type="date">. */
export function toDateInput(date: string | null | undefined) {
  return date ? date.slice(0, 10) : "";
}

/** Uma tarefa só atrasa depois que o dia do prazo termina. */
export function isOverdue(date: string | null | undefined, now = new Date()) {
  return !!date && toDateInput(date) < todayFormat.format(now);
}

export function formatRelative(date: string) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`;
  return `${Math.floor(diff / 86400)}d atrás`;
}
