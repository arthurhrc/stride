"use client";

import { useState } from "react";
import { Plus, Play, CheckCircle2, Zap } from "lucide-react";
import { KanbanBoard, type KanbanBoardProps } from "@/components/board/kanban-board";
import type { TaskDefaults } from "@/components/task/create-task-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";
import { allTasks, byOrder, mapTasks, replaceTask, sumPoints, taskPoints } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import type { SpaceWithData, SprintData, TaskData } from "@/types";

interface Props {
  space: SpaceWithData;
  tasks: TaskData[];
  onSpaceChange: (change: (prev: SpaceWithData) => SpaceWithData) => void;
  onTaskClick: (task: TaskData) => void;
  onMove: KanbanBoardProps["onMove"];
  onAdd: (defaults: TaskDefaults) => void;
}

const SPRINT_STATUS: Record<string, { label: string; className: string }> = {
  active: { label: "Ativo", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  completed: { label: "Encerrado", className: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
  planning: { label: "Planejamento", className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
};

function SprintBadge({ status }: { status: string }) {
  const { label, className } = SPRINT_STATUS[status] ?? SPRINT_STATUS.planning;
  return <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", className)}>{label}</span>;
}

function percent(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function BacklogRow({ task, sprints, onAssign, onClick }: {
  task: TaskData;
  sprints: SprintData[];
  onAssign: (sprintId: string | null) => void;
  onClick: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 pr-2 hover:border-violet-200 dark:hover:border-violet-700">
      <button onClick={onClick} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-3 text-left">
        <span
          className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-gray-100 px-1 text-xs font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-200"
          title={task.storyPoints == null ? "Pontos sugeridos pela prioridade" : "Story points"}
        >
          {taskPoints(task)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-gray-800 dark:text-gray-100">{task.title}</span>
        {task.assignee && <Avatar name={task.assignee.name} color={task.assignee.avatarColor} size="sm" />}
      </button>
      <select
        aria-label={`Sprint de ${task.title}`}
        value={task.sprintId ?? ""}
        onChange={(e) => onAssign(e.target.value || null)}
        className="h-11 max-w-28 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-2 text-xs text-gray-800 dark:text-gray-100 outline-none focus:border-violet-500 sm:h-8"
      >
        <option value="">Backlog</option>
        {sprints.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
    </div>
  );
}

export function ScrumView({ space, tasks, onSpaceChange, onTaskClick, onMove, onAdd }: Props) {
  const { sprints } = space;
  const activeSprint = sprints.find((s) => s.status === "active");
  const openSprints = sprints.filter((s) => s.status !== "completed");
  const [tab, setTab] = useState<"board" | "backlog">(activeSprint ? "board" : "backlog");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");

  // O progresso considera todas as tarefas, mesmo com uma busca ativa.
  const everyTask = allTasks(space);
  const activeTasks = everyTask.filter((t) => activeSprint && t.sprintId === activeSprint.id);
  const totalPoints = sumPoints(activeTasks);
  const donePoints = sumPoints(activeTasks.filter((t) => t.status.type === "done"));

  async function createSprint(e: React.FormEvent) {
    e.preventDefault();
    const sprint = await api<SprintData>("POST", "sprints", { spaceId: space.id, name, goal });
    if (!sprint) return;
    onSpaceChange((prev) => ({ ...prev, sprints: [...prev.sprints, sprint] }));
    setName("");
    setGoal("");
    setCreating(false);
  }

  async function startSprint(sprint: SprintData) {
    if (activeSprint) {
      const ok = await confirmAction({
        title: `Iniciar ${sprint.name}?`,
        description: `${activeSprint.name} está ativo e voltará para planejamento.`,
        action: "Iniciar sprint",
      });
      if (!ok) return;
    }
    const updated = await api<SprintData>("PATCH", `sprints/${sprint.id}`, {
      status: "active",
      startDate: new Date().toISOString(),
    });
    if (!updated) return;
    onSpaceChange((prev) => ({
      ...prev,
      sprints: prev.sprints.map((s) => {
        if (s.id === updated.id) return updated;
        return s.status === "active" ? { ...s, status: "planning" } : s;
      }),
    }));
    setTab("board");
  }

  async function completeSprint(sprint: SprintData) {
    const open = activeTasks.filter((t) => t.status.type !== "done").length;
    const ok = await confirmAction({
      title: `Encerrar ${sprint.name}?`,
      description: open
        ? `${open === 1 ? "1 tarefa não concluída volta" : `${open} tarefas não concluídas voltam`} para o backlog.`
        : "Nenhuma tarefa ficou pendente.",
      action: "Encerrar sprint",
    });
    if (!ok) return;
    const updated = await api<SprintData>("PATCH", `sprints/${sprint.id}`, {
      status: "completed",
      endDate: new Date().toISOString(),
    });
    if (!updated) return;
    onSpaceChange((prev) => ({
      ...mapTasks(prev, (t) =>
        t.sprintId === sprint.id && t.status.type !== "done" ? { ...t, sprintId: null } : t
      ),
      sprints: prev.sprints.map((s) => (s.id === updated.id ? updated : s)),
    }));
    setTab("backlog");
  }

  async function assign(task: TaskData, sprintId: string | null) {
    const updated = await api<TaskData>("PATCH", `tasks/${task.id}`, { sprintId });
    if (updated) onSpaceChange((prev) => replaceTask(prev, updated));
  }

  const backlog = tasks.filter((t) => !t.sprintId).sort(byOrder);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-100 dark:border-gray-800 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-2">
          {activeSprint ? (
            <>
              <Zap className="h-4 w-4 shrink-0 text-emerald-500" />
              <span className="shrink-0 font-semibold text-gray-900 dark:text-gray-100">{activeSprint.name}</span>
              {activeSprint.goal && <span className="truncate text-sm text-gray-500 dark:text-gray-400">{activeSprint.goal}</span>}
            </>
          ) : (
            <span className="text-sm text-gray-500 dark:text-gray-400">Nenhum sprint ativo</span>
          )}
        </div>

        {totalPoints > 0 && (
          <div className="flex items-center gap-2">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${percent(donePoints, totalPoints)}%` }} />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">{donePoints}/{totalPoints} pts</span>
          </div>
        )}

        <div className="flex items-center gap-0.5 rounded-lg border border-gray-200 dark:border-gray-700 p-0.5">
          {(["board", "backlog"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className={cn(
                "min-h-10 rounded-md px-2.5 text-sm transition-colors sm:min-h-7",
                tab === key ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              )}
            >
              {key === "board" ? "Sprint" : "Backlog"}
            </button>
          ))}
        </div>

        {activeSprint && (
          <Button variant="secondary" onClick={() => completeSprint(activeSprint)} className="h-11 sm:h-8">
            <CheckCircle2 className="h-4 w-4" /> Encerrar sprint
          </Button>
        )}
      </div>

      {tab === "board" ? (
        <div className="min-h-0 flex-1">
          {activeSprint ? (
            <KanbanBoard
              statuses={space.statuses}
              tasks={tasks.filter((t) => t.sprintId === activeSprint.id)}
              onTaskClick={onTaskClick}
              onMove={onMove}
              onAdd={(statusId) => onAdd({ statusId, sprintId: activeSprint.id })}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Nenhum sprint ativo</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Crie um sprint no backlog e inicie quando o time estiver pronto.</p>
              <Button onClick={() => setTab("backlog")}>Ir para o backlog</Button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto p-4 sm:p-6 lg:flex-row lg:gap-6">
          <section className="min-w-0 lg:flex-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-700 dark:text-gray-200">
                Backlog <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({backlog.length})</span>
              </h2>
              <Button variant="ghost" onClick={() => onAdd({})}>
                <Plus className="h-4 w-4" /> Adicionar
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              {backlog.map((task) => (
                <BacklogRow
                  key={task.id}
                  task={task}
                  sprints={openSprints}
                  onAssign={(sprintId) => assign(task, sprintId)}
                  onClick={() => onTaskClick(task)}
                />
              ))}
              {backlog.length === 0 && (
                <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">Nenhuma tarefa no backlog</p>
              )}
            </div>
          </section>

          <section className="shrink-0 lg:w-72">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-700 dark:text-gray-200">Sprints</h2>
              <Button variant="ghost" onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" /> Novo
              </Button>
            </div>

            {creating && (
              <form onSubmit={createSprint} className="mb-3 flex flex-col gap-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-900/20 p-3">
                <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome do sprint" placeholder="Nome do sprint" maxLength={80} required autoFocus />
                <Input value={goal} onChange={(e) => setGoal(e.target.value)} aria-label="Meta do sprint" placeholder="Meta (opcional)" maxLength={500} />
                <div className="flex gap-2">
                  <Button type="submit">Criar</Button>
                  <Button type="button" variant="ghost" onClick={() => setCreating(false)}>Cancelar</Button>
                </div>
              </form>
            )}

            <div className="flex flex-col gap-2">
              {sprints.map((sprint) => {
                const sprintTasks = everyTask.filter((t) => t.sprintId === sprint.id);
                const done = sprintTasks.filter((t) => t.status.type === "done").length;
                return (
                  <div key={sprint.id} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">{sprint.name}</span>
                      <SprintBadge status={sprint.status} />
                    </div>
                    {sprint.goal && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{sprint.goal}</p>}
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      {sprintTasks.length === 0 ? "Sem tarefas" : `${done} de ${sprintTasks.length} concluídas`}
                    </p>
                    {sprintTasks.length > 0 && (
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent(done, sprintTasks.length)}%` }} />
                      </div>
                    )}
                    {sprint.status === "planning" && (
                      <Button className="mt-3 w-full" onClick={() => startSprint(sprint)}>
                        <Play className="h-3.5 w-3.5" /> Iniciar sprint
                      </Button>
                    )}
                  </div>
                );
              })}
              {sprints.length === 0 && !creating && (
                <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">Nenhum sprint criado</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
