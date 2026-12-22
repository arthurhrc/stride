import type { SpaceWithData, TaskData } from "@/types";
import { placeBefore } from "./task-order";

const PRIORITY_POINTS: Record<string, number> = { urgent: 13, high: 8, normal: 5, low: 2 };

export function byOrder(a: TaskData, b: TaskData) {
  return a.order - b.order || a.createdAt.localeCompare(b.createdAt);
}

/** Pontos da tarefa; sem estimativa, usa um valor sugerido pela prioridade. */
export function taskPoints(task: TaskData) {
  return task.storyPoints ?? PRIORITY_POINTS[task.priority] ?? 5;
}

export function sumPoints(tasks: TaskData[]) {
  return tasks.reduce((sum, task) => sum + taskPoints(task), 0);
}

export function allTasks(space: SpaceWithData) {
  return space.lists.flatMap((list) => list.tasks);
}

export function mapTasks(space: SpaceWithData, change: (task: TaskData) => TaskData): SpaceWithData {
  return { ...space, lists: space.lists.map((list) => ({ ...list, tasks: list.tasks.map(change) })) };
}

export function insertTask(space: SpaceWithData, task: TaskData): SpaceWithData {
  return {
    ...space,
    lists: space.lists.map((list) =>
      list.id === task.listId ? { ...list, tasks: [...list.tasks, task] } : list
    ),
  };
}

export function removeTask(space: SpaceWithData, id: string): SpaceWithData {
  return {
    ...space,
    lists: space.lists.map((list) => ({ ...list, tasks: list.tasks.filter((task) => task.id !== id) })),
  };
}

/** Troca os dados da tarefa, inclusive quando ela mudou de lista. */
export function replaceTask(space: SpaceWithData, task: TaskData): SpaceWithData {
  const current = allTasks(space).find((other) => other.id === task.id);
  if (current?.listId !== task.listId) return insertTask(removeTask(space, task.id), task);
  return mapTasks(space, (other) => (other.id === task.id ? task : other));
}

/** Mesma regra da rota /move, aplicada na tela antes da resposta do servidor. */
export function moveTask(space: SpaceWithData, id: string, statusId: string, beforeId: string | null) {
  const status = space.statuses.find((s) => s.id === statusId);
  if (!status) return space;
  const column = allTasks(space).filter((task) => task.statusId === statusId).sort(byOrder);
  const ids = placeBefore(column.map((task) => task.id), id, beforeId);
  const order = new Map(ids.map((taskId, index) => [taskId, index]));
  return mapTasks(space, (task) => {
    if (!order.has(task.id)) return task;
    return { ...task, order: order.get(task.id)!, statusId, status };
  });
}
