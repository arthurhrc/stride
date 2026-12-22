"use client";

import { useMemo, useState } from "react";
import { Kanban, List, Plus, Search, Settings } from "lucide-react";
import { KanbanBoard } from "@/components/board/kanban-board";
import { ListView } from "@/components/board/list-view";
import { CanvasView } from "@/components/methodology/canvas-view";
import { OkrView } from "@/components/methodology/okr-view";
import { RetroView } from "@/components/methodology/retro-view";
import { ScrumView } from "@/components/methodology/scrum-view";
import { SpaceSettingsDialog } from "@/components/space/space-settings-dialog";
import { CreateTaskDialog, type TaskDefaults } from "@/components/task/create-task-dialog";
import { TaskDetailModal } from "@/components/task/task-detail-modal";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
import { getMethodology } from "@/lib/methodologies";
import { allTasks, insertTask, moveTask, removeTask, replaceTask } from "@/lib/tasks";
import { useSpaceSync } from "@/lib/use-space-sync";
import { cn } from "@/lib/utils";
import { MenuButton } from "../workspace-shell";
import type { SpaceWithData, TaskData, UserSummary } from "@/types";

interface Props {
  space: SpaceWithData;
  workspaceSlug: string;
  isOwner: boolean;
  isShared: boolean;
  currentUser: UserSummary;
  members: UserSummary[];
}

type View = "main" | "board" | "list";

export function SpaceClient({ space: initialSpace, workspaceSlug, isOwner, isShared, currentUser, members }: Props) {
  const [space, setSpace] = useState(initialSpace);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState<TaskDefaults | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const methodology = getMethodology(space.methodologyType);
  // No Kanban o quadro já é a vista principal.
  const isKanban = methodology.type === "kanban";
  const [chosenView, setView] = useState<View>("main");
  const view = isKanban && chosenView === "main" ? "board" : chosenView;
  const showsTasks = view !== "main" || methodology.type === "scrum";

  const tasks = useMemo(() => allTasks(space), [space]);
  const visibleTasks = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tasks;
    return tasks.filter((t) => `${t.title} ${t.description ?? ""}`.toLowerCase().includes(term));
  }, [search, tasks]);
  const selectedTask = tasks.find((t) => t.id === selectedId);

  // Sozinha no workspace, a pessoa não tem mudanças de ninguém para receber.
  // Com um painel aberto, a sincronização espera para não mexer no que está sendo editado.
  useSpaceSync(space.id, isShared && !selectedId && !creating && !settingsOpen, setSpace);

  const openTask = (task: TaskData) => setSelectedId(task.id);
  const addTask = (task: TaskData) => setSpace((prev) => insertTask(prev, task));

  async function handleMove(task: TaskData, statusId: string, beforeId: string | null) {
    setSpace((prev) => moveTask(prev, task.id, statusId, beforeId));
    const saved = await api("POST", `tasks/${task.id}/move`, { statusId, beforeId });
    if (!saved) setSpace((prev) => replaceTask(prev, task));
  }

  const activeSprintId = space.sprints.find((s) => s.status === "active")?.id;
  const views = [
    ...(isKanban ? [] : [{ key: "main" as const, label: methodology.label, icon: null }]),
    { key: "board" as const, label: isKanban ? "Quadro" : "Tarefas", icon: Kanban },
    { key: "list" as const, label: "Lista", icon: List },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex flex-wrap items-center gap-2 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2.5 sm:gap-3 sm:px-6">
        <MenuButton />
        <div className="mr-auto flex min-w-0 flex-1 items-center gap-2">
          <span className="text-xl">{space.icon}</span>
          <h1 className="truncate text-base font-bold text-gray-900 dark:text-gray-100 sm:text-xl">{space.name}</h1>
        </div>

        <div className="order-last flex w-full items-center gap-2 lg:order-none lg:w-auto">
          <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-gray-200 dark:border-gray-700 p-0.5">
            {views.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setView(key)}
                aria-label={label}
                aria-pressed={view === key}
                className={cn(
                  "flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm transition-colors sm:min-h-7",
                  view === key ? "bg-brand text-brand-fg" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                )}
              >
                {Icon ? <Icon className="h-4 w-4" /> : <span aria-hidden className={cn("h-3.5 w-3.5 rounded", methodology.surface)} />}
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {showsTasks && (
            <div className="relative min-w-0 flex-1 lg:w-52">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar tarefas..."
                aria-label="Buscar tarefas"
                className="h-11 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-8 pr-3 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 placeholder:text-gray-500 dark:text-gray-100 sm:h-8 sm:text-sm"
              />
            </div>
          )}
        </div>

        <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)} aria-label="Configurações do espaço" className="h-11 w-11 shrink-0 sm:h-8 sm:w-8">
          <Settings className="h-4 w-4" />
        </Button>
        <Button
          onClick={() => setCreating(methodology.type === "scrum" ? { sprintId: activeSprintId } : {})}
          aria-label="Nova tarefa"
          className="h-11 shrink-0 sm:h-8"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Nova tarefa</span>
        </Button>
      </header>

      <div className={cn("min-h-0 flex-1", view === "list" ? "bg-white dark:bg-gray-900" : methodology.surface)}>
        {view === "board" && (
          <KanbanBoard
            statuses={space.statuses}
            tasks={visibleTasks}
            onTaskClick={openTask}
            onMove={handleMove}
            onAdd={(statusId) => setCreating({ statusId })}
          />
        )}
        {view === "list" && <ListView lists={space.lists} tasks={visibleTasks} onTaskClick={openTask} />}
        {view === "main" && methodology.type === "scrum" && (
          <ScrumView
            space={space}
            tasks={visibleTasks}
            onSpaceChange={setSpace}
            onTaskClick={openTask}
            onMove={handleMove}
            onAdd={setCreating}
          />
        )}
        {view === "main" && methodology.type === "okr" && (
          <OkrView space={space} members={members} currentUser={currentUser} onSpaceChange={setSpace} />
        )}
        {view === "main" && methodology.type === "canvas" && <CanvasView space={space} onSpaceChange={setSpace} />}
        {view === "main" && methodology.type === "retro" && (
          <RetroView space={space} currentUser={currentUser} onSpaceChange={setSpace} onTaskCreated={addTask} />
        )}
      </div>

      {settingsOpen && (
        <SpaceSettingsDialog
          space={space}
          workspaceSlug={workspaceSlug}
          canDelete={isOwner}
          onSpaceChange={setSpace}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {creating && (
        <CreateTaskDialog
          space={space}
          members={members}
          defaults={creating}
          onClose={() => setCreating(null)}
          onCreated={addTask}
        />
      )}
      {selectedTask && (
        <TaskDetailModal
          key={selectedTask.id}
          task={selectedTask}
          space={space}
          members={members}
          currentUser={currentUser}
          onClose={() => setSelectedId(null)}
          onUpdate={(task) => setSpace((prev) => replaceTask(prev, task))}
          onDelete={(id) => {
            setSelectedId(null);
            setSpace((prev) => removeTask(prev, id));
          }}
        />
      )}
    </div>
  );
}
