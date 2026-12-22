import { cn } from "@/lib/utils";
import type { Priority } from "@/types";

export const PRIORITIES: Record<Priority, { label: string; dot: string; badge: string }> = {
  urgent: { label: "Urgente", dot: "bg-red-500", badge: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" },
  high: { label: "Alta", dot: "bg-orange-400", badge: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400" },
  normal: { label: "Normal", dot: "bg-blue-400", badge: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" },
  low: { label: "Baixa", dot: "bg-gray-300 dark:bg-gray-500", badge: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400" },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { label, badge } = PRIORITIES[priority];
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium", badge)}>
      {label}
    </span>
  );
}
