import type { MethodologyType } from "@/types";

interface Board {
  pitch: string;
  columns: { name: string; cards: string[] }[];
}

/** Exemplo de cada metodologia no quadro da página inicial. */
export const BOARDS: Record<MethodologyType, Board> = {
  kanban: {
    pitch: "No Kanban, o trabalho anda de coluna em coluna até ficar pronto.",
    columns: [
      { name: "A fazer", cards: ["Revisar paleta de cores", "Documentar componentes"] },
      { name: "Em andamento", cards: ["Criar wireframes"] },
      { name: "Concluído", cards: ["Exportar assets"] },
    ],
  },
  scrum: {
    pitch: "No Scrum, o time puxa do backlog o que cabe em cada sprint.",
    columns: [
      { name: "Backlog", cards: ["Testes das rotas de API", "Documentação da API"] },
      { name: "Sprint 1", cards: ["Implementar CRUD de tarefas"] },
      { name: "Concluído", cards: ["Setup do banco de dados"] },
    ],
  },
  okr: {
    pitch: "No OKR, cada objetivo mostra se está no prazo ou pede atenção.",
    columns: [
      { name: "No prazo", cards: ["Aumentar presença de marca"] },
      { name: "Em risco", cards: ["Gerar 50 leads qualificados"] },
      { name: "Concluído", cards: [] },
    ],
  },
  canvas: {
    pitch: "No Canvas, as hipóteses do negócio ficam lado a lado.",
    columns: [
      { name: "Parceiros", cards: ["Neon, Vercel e Radix UI"] },
      { name: "Proposta de valor", cards: ["Cinco metodologias em um lugar"] },
      { name: "Clientes", cards: ["Times de produto e tecnologia"] },
    ],
  },
  retro: {
    pitch: "Na Retrospectiva, o time decide o que muda no próximo ciclo.",
    columns: [
      { name: "Começar", cards: ["Pair programming com frequência"] },
      { name: "Parar", cards: ["Reuniões diárias longas demais"] },
      { name: "Continuar", cards: ["Retrospectivas quinzenais"] },
    ],
  },
};
