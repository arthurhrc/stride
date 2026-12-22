"use client";

import { useState } from "react";
import { Calendar, MessageSquare, ChevronDown, ChevronRight } from "lucide-react";
import { formatDay, isOverdue } from "@/lib/dates";
import { byOrder } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { PriorityBadge } from "@/components/ui/badge";
import type { TaskData, TaskListData } from "@/types";

interface ListViewProps {
  lists: TaskListData[];
  tasks: TaskData[];
  onTaskClick: (task: TaskData) => void;
}

function TaskRow({ task, onTaskClick }: { task: TaskData; onTaskClick: (t: TaskData) => void }) {
  const done = task.status.type === "done";
  const overdue = !done && isOverdue(task.dueDate);
  const comments = task._count?.comments ?? 0;

  return (
    <button
      onClick={() => onTaskClick(task)}
      className="flex min-h-11 w-full flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-100 dark:border-gray-800 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
    >
      <span
        className="h-3 w-3 shrink-0 rounded-full border-2"
        style={{ borderColor: task.status.color, backgroundColor: done ? task.status.color : "transparent" }}
        title={task.status.name}
      />
      <span className={cn("min-w-0 flex-1 truncate text-sm", done ? "line-through text-gray-400 dark:text-gray-500" : "text-gray-800 dark:text-gray-100")}>
        {task.title}
      </span>
      <span className="flex w-full items-center gap-3 pl-6 sm:w-auto sm:pl-0">
        {comments > 0 && (
          <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <MessageSquare className="h-3 w-3" />
            {comments}
          </span>
        )}
        {task.dueDate && (
          <span className={cn("flex items-center gap-1 text-xs", overdue ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400")}>
            <Calendar className="h-3 w-3" />
            {formatDay(task.dueDate)}
          </span>
        )}
        <span className="sm:w-16"><PriorityBadge priority={task.priority} /></span>
        <span className="w-6">
          {task.assignee && <Avatar name={task.assignee.name} color={task.assignee.avatarColor} size="sm" />}
        </span>
      </span>
    </button>
  );
}

export function ListView({ lists, tasks, onTaskClick }: ListViewProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  return (
    <div className="h-full overflow-y-auto">
      {lists.map((list) => {
        const listTasks = tasks.filter((t) => t.listId === list.id).sort(byOrder);
        const isCollapsed = collapsed[list.id];
        const Chevron = isCollapsed ? ChevronRight : ChevronDown;
        return (
          <section key={list.id}>
            <button
              onClick={() => setCollapsed((c) => ({ ...c, [list.id]: !c[list.id] }))}
              aria-expanded={!isCollapsed}
              className="flex min-h-11 w-full items-center gap-2 bg-gray-50 dark:bg-gray-800/60 px-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Chevron className="h-4 w-4 text-gray-400" />
              {list.name}
              <span className="text-xs font-normal text-gray-500 dark:text-gray-400">({listTasks.length})</span>
            </button>
            {!isCollapsed && listTasks.map((task) => <TaskRow key={task.id} task={task} onTaskClick={onTaskClick} />)}
            {!isCollapsed && listTasks.length === 0 && (
              <p className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">Nenhuma tarefa</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
