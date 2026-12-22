export const DEFAULT_STATUSES = [
  { name: "A fazer", color: "#94a3b8", order: 0, type: "not_started" },
  { name: "Em andamento", color: "#3b82f6", order: 1, type: "active" },
  { name: "Em revisão", color: "#f59e0b", order: 2, type: "active" },
  { name: "Concluído", color: "#22c55e", order: 3, type: "done" },
];

/** Estrutura mínima para um espaço novo já aceitar tarefas. */
export const defaultSpaceContent = {
  statuses: { create: DEFAULT_STATUSES },
  lists: { create: { name: "Backlog", order: 0 } },
};
