import type { MethodologyType } from "@/types";

export const METHODOLOGIES: { type: MethodologyType; emoji: string; label: string; desc: string }[] = [
  { type: "kanban", emoji: "🗂️", label: "Kanban", desc: "Quadro visual de tarefas por status" },
  { type: "scrum", emoji: "🏃", label: "Scrum", desc: "Sprints, backlog e board ágil" },
  { type: "okr", emoji: "🎯", label: "OKR", desc: "Objetivos e resultados-chave" },
  { type: "canvas", emoji: "🧩", label: "Business Canvas", desc: "Modelo de negócio em 9 blocos" },
  { type: "retro", emoji: "🔄", label: "Retrospectiva", desc: "Start, Stop e Continue com votação" },
];

export function getMethodology(type: string) {
  return METHODOLOGIES.find((m) => m.type === type) ?? METHODOLOGIES[0];
}
