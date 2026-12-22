"use client";

import { useEffect, useId, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus } from "lucide-react";
import { byOrder } from "@/lib/tasks";
import { setDragging } from "@/lib/use-space-sync";
import { cn } from "@/lib/utils";
import { TaskCard } from "./task-card";
import type { TaskData, TaskStatusData } from "@/types";

export interface KanbanBoardProps {
  statuses: TaskStatusData[];
  tasks: TaskData[];
  onTaskClick: (task: TaskData) => void;
  onMove: (task: TaskData, statusId: string, beforeId: string | null) => void;
  onAdd: (statusId: string) => void;
}

// O cartão sob o ponteiro tem prioridade; no espaço vazio, vale a coluna.
const detectCollision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  if (!hits.length) return closestCorners(args);
  const cards = hits.filter((hit) => !args.droppableContainers.find((c) => c.id === hit.id)?.data.current?.column);
  return cards.length ? cards : hits;
};

function SortableTaskCard({ task, onTaskClick }: { task: TaskData; onTaskClick: (t: TaskData) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("rounded-xl focus-visible:outline-2 focus-visible:outline-brand", isDragging && "opacity-40")}
      {...attributes}
      {...listeners}
      onKeyDown={(e) => {
        if (e.key === "Enter") onTaskClick(task);
        else listeners?.onKeyDown?.(e);
      }}
    >
      <TaskCard task={task} onClick={onTaskClick} />
    </div>
  );
}

function KanbanColumn({ status, tasks, onTaskClick, onAdd }: {
  status: TaskStatusData;
  tasks: TaskData[];
  onTaskClick: (t: TaskData) => void;
  onAdd: (statusId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id, data: { column: true } });
  return (
    <section
      ref={setNodeRef}
      aria-label={status.name}
      className={cn("flex h-full w-72 max-w-[85vw] shrink-0 flex-col rounded-2xl bg-white/55 p-2 dark:bg-black/25 lg:w-auto lg:min-w-60 lg:max-w-sm lg:flex-1 transition-colors", isOver && "bg-white dark:bg-black/45")}
    >
      <div className="mb-2 flex items-center gap-2 px-2 pt-1">
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: status.color }} />
        <h2 className="truncate text-base font-bold text-gray-900 dark:text-gray-100">{status.name}</h2>
        <span className="ml-auto px-1 text-sm font-semibold text-gray-600 dark:text-gray-300">
          {tasks.length}
        </span>
      </div>

      <div className="flex min-h-0 flex-col gap-2 overflow-y-auto p-1">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onTaskClick={onTaskClick} />
          ))}
        </SortableContext>
      </div>

      <button
        onClick={() => onAdd(status.id)}
        className="mt-1 flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-white/70 dark:hover:bg-black/20 sm:min-h-9"
      >
        <Plus className="h-4 w-4" /> Adicionar tarefa
      </button>
    </section>
  );
}

export function KanbanBoard({ statuses, tasks, onTaskClick, onMove, onAdd }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<TaskData | null>(null);
  const contextId = useId();

  const isDragging = activeTask !== null;
  useEffect(() => {
    setDragging(isDragging);
    return () => setDragging(false);
  }, [isDragging]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // No toque, segurar inicia o arraste e deslizar continua rolando a tela.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    })
  );

  const column = (statusId: string) => tasks.filter((t) => t.statusId === statusId).sort(byOrder);

  const nameOf = (id: string | number | undefined) =>
    tasks.find((t) => t.id === id)?.title ?? statuses.find((s) => s.id === id)?.name ?? "";
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${nameOf(active.id)} selecionada.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} sobre ${nameOf(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)} solta em ${nameOf(over.id)}.` : "Movimento cancelado."),
    onDragCancel: () => "Movimento cancelado.",
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTask(null);
    const task = tasks.find((t) => t.id === active.id);
    if (!task || !over || over.id === active.id) return;

    const target = tasks.find((t) => t.id === over.id);
    if (!target) {
      onMove(task, String(over.id), null);
      return;
    }
    const siblings = column(target.statusId);
    const from = siblings.findIndex((t) => t.id === task.id);
    const to = siblings.findIndex((t) => t.id === target.id);
    // Descendo na mesma coluna, a tarefa fica depois do cartão de destino.
    const before = from !== -1 && from < to ? siblings[to + 1] : target;
    onMove(task, target.statusId, before?.id ?? null);
  }

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={detectCollision}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "Pressione Enter para abrir. Pressione espaço para mover com as setas, espaço para soltar e Esc para cancelar.",
        },
      }}
      onDragStart={({ active }) => setActiveTask(tasks.find((t) => t.id === active.id) ?? null)}
      onDragCancel={() => setActiveTask(null)}
      onDragEnd={handleDragEnd}
    >
      <div className="relative flex h-full gap-2 overflow-x-auto p-2 sm:p-4">
        {statuses.map((status) => (
          <KanbanColumn key={status.id} status={status} tasks={column(status.id)} onTaskClick={onTaskClick} onAdd={onAdd} />
        ))}
      </div>
      <DragOverlay>{activeTask && <TaskCard task={activeTask} dragging />}</DragOverlay>
    </DndContext>
  );
}
