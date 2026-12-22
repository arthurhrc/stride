import type { MethodologyType } from "@/types";

interface Methodology {
  type: MethodologyType;
  label: string;
  desc: string;
  /** Classe da cor de fundo que identifica a metodologia em todo o app. */
  surface: string;
}

export const METHODOLOGIES: Methodology[] = [
  { type: "kanban", label: "Kanban", desc: "O trabalho anda de coluna em coluna até ficar pronto", surface: "bg-kanban" },
  { type: "scrum", label: "Scrum", desc: "O time puxa do backlog o que cabe em cada sprint", surface: "bg-scrum" },
  { type: "okr", label: "OKR", desc: "Objetivos medidos por resultados-chave", surface: "bg-okr" },
  { type: "canvas", label: "Business Canvas", desc: "O modelo de negócio em nove blocos", surface: "bg-canvas" },
  { type: "retro", label: "Retrospectiva", desc: "Começar, parar e continuar, com votação", surface: "bg-retro" },
];

export function getMethodology(type: string) {
  return METHODOLOGIES.find((m) => m.type === type) ?? METHODOLOGIES[0];
}
