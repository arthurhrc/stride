import { MessageSquare, Calendar } from "lucide-react";
import { formatDay, isOverdue } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { PRIORITIES } from "@/components/ui/badge";
import type { TaskData } from "@/types";

interface TaskCardProps {
  task: TaskData;
  onClick?: (task: TaskData) => void;
  dragging?: boolean;
}

export function TaskCard({ task, onClick, dragging }: TaskCardProps) {
  const overdue = task.status.type !== "done" && isOverdue(task.dueDate);
  const priority = PRIORITIES[task.priority];
  const comments = task._count?.comments ?? 0;

  return (
    <div
      onClick={() => onClick?.(task)}
      className={cn(
        "cursor-pointer rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 shadow-sm transition-shadow hover:shadow-md hover:border-violet-200 dark:hover:border-violet-700",
        dragging && "rotate-1 shadow-lg"
      )}
    >
      <div className="flex items-start gap-2">
        <div className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", priority.dot)} title={`Prioridade ${priority.label.toLowerCase()}`} />
        <p className="min-w-0 flex-1 break-words text-sm font-medium text-gray-800 dark:text-gray-100 leading-snug">{task.title}</p>
      </div>

      {(task.dueDate || comments > 0 || task.assignee) && (
        <div className="mt-2 flex items-center gap-1.5">
          {task.dueDate && (
            <span className={cn("flex items-center gap-1 rounded px-1.5 py-0.5 text-xs", overdue ? "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400" : "bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400")}>
              <Calendar className="h-3 w-3" />
              {formatDay(task.dueDate)}
              {overdue && <span className="sr-only">, atrasada</span>}
            </span>
          )}
          {comments > 0 && (
            <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <MessageSquare className="h-3 w-3" />
              {comments}
            </span>
          )}
          {task.assignee && <Avatar name={task.assignee.name} color={task.assignee.avatarColor} size="sm" className="ml-auto" />}
        </div>
      )}
    </div>
  );
}
