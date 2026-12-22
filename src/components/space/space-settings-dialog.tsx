"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { confirmAction, toast } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";
import { allTasks, mapTasks } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { SpaceFields, type SpaceValues } from "./space-fields";
import type { SpaceSummary, SpaceWithData, TaskListData, TaskStatusData } from "@/types";

interface Props {
  space: SpaceWithData;
  workspaceSlug: string;
  canDelete: boolean;
  onSpaceChange: (change: (prev: SpaceWithData) => SpaceWithData) => void;
  onClose: () => void;
}

const TABS = [
  { key: "general", label: "Geral" },
  { key: "statuses", label: "Status" },
  { key: "lists", label: "Listas" },
] as const;

const STATUS_TYPES = [
  { value: "not_started", label: "Não iniciado" },
  { value: "active", label: "Em andamento" },
  { value: "done", label: "Concluído" },
];

function GeneralTab({ space, workspaceSlug, canDelete, onSpaceChange, onClose }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<SpaceValues>({
    name: space.name, icon: space.icon, methodologyType: space.methodologyType,
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const updated = await api<SpaceSummary>("PATCH", `spaces/${space.id}`, values);
    if (!updated) return;
    onSpaceChange((prev) => ({ ...prev, ...updated }));
    router.refresh();
    onClose();
  }

  async function handleDelete() {
    const total = allTasks(space).length;
    const ok = await confirmAction({
      title: `Excluir o espaço ${space.name}?`,
      description: `Todo o conteúdo será apagado${total ? `, incluindo ${total} tarefa${total === 1 ? "" : "s"}` : ""}. Não dá para desfazer.`,
      action: "Excluir espaço",
      danger: true,
    });
    if (!ok || !(await api("DELETE", `spaces/${space.id}`))) return;
    router.push(`/app/${workspaceSlug}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <SpaceFields values={values} onChange={(change) => setValues((prev) => ({ ...prev, ...change }))} />
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Trocar a metodologia não apaga nada: o conteúdo da anterior volta a aparecer se você voltar para ela.
      </p>
      <div className="flex items-center justify-between gap-2">
        {canDelete ? (
          <Button type="button" variant="ghost" onClick={handleDelete} className="text-red-600 dark:text-red-400">
            <Trash2 className="h-4 w-4" /> Excluir espaço
          </Button>
        ) : <span />}
        <Button type="submit" disabled={!values.name.trim()}>Salvar</Button>
      </div>
    </form>
  );
}

/** Campo que grava ao sair e volta ao valor anterior se a gravação falhar. */
function NameInput({ value, label, onSave }: { value: string; label: string; onSave: (name: string) => Promise<unknown> }) {
  const [name, setName] = useState(value);
  return (
    <Input
      aria-label={label}
      value={name}
      maxLength={40}
      onChange={(e) => setName(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      onBlur={async () => {
        if (name.trim() === value) return;
        if (!name.trim() || !(await onSave(name.trim()))) setName(value);
      }}
    />
  );
}

function AddForm({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => Promise<unknown> }) {
  const [name, setName] = useState("");
  return (
    <form
      className="mt-2 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onAdd(name)) setName("");
      }}
    >
      <Input aria-label={placeholder} placeholder={placeholder} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      <Button type="submit" variant="secondary" disabled={!name.trim()}><Plus className="h-4 w-4" /> Adicionar</Button>
    </form>
  );
}

function StatusesTab({ space, onSpaceChange }: Pick<Props, "space" | "onSpaceChange">) {
  async function update(status: TaskStatusData, change: Partial<TaskStatusData>) {
    const updated = await api<TaskStatusData>("PATCH", `statuses/${status.id}`, change);
    if (!updated) return null;
    onSpaceChange((prev) => ({
      ...mapTasks(prev, (task) => (task.statusId === updated.id ? { ...task, status: updated } : task)),
      statuses: prev.statuses.map((s) => (s.id === updated.id ? updated : s)),
    }));
    return updated;
  }

  async function moveUp(index: number) {
    const [previous, status] = [space.statuses[index - 1], space.statuses[index]];
    if (!(await api("PATCH", `statuses/${status.id}`, { beforeId: previous.id }))) return;
    onSpaceChange((prev) => {
      const statuses = prev.statuses.filter((s) => s.id !== status.id);
      statuses.splice(statuses.findIndex((s) => s.id === previous.id), 0, status);
      return { ...prev, statuses };
    });
  }

  async function add(name: string) {
    const created = await api<TaskStatusData>("POST", "statuses", {
      spaceId: space.id, name, color: "#8b5cf6", type: "active",
    });
    if (created) onSpaceChange((prev) => ({ ...prev, statuses: [...prev.statuses, created] }));
    return created;
  }

  async function remove(status: TaskStatusData) {
    if (!(await api("DELETE", `statuses/${status.id}`))) return;
    onSpaceChange((prev) => ({ ...prev, statuses: prev.statuses.filter((s) => s.id !== status.id) }));
    toast(`Status ${status.name} excluído`);
  }

  return (
    <div>
      <ul className="flex flex-col gap-3">
        {space.statuses.map((status, index) => (
          <li key={status.id} className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
            <input
              key={status.color}
              type="color"
              aria-label={`Cor de ${status.name}`}
              defaultValue={status.color}
              onBlur={(e) => e.target.value !== status.color && update(status, { color: e.target.value })}
              className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-transparent p-1 dark:border-gray-700"
            />
            <div className="min-w-0 flex-1 basis-40">
              <NameInput value={status.name} label={`Nome do status ${status.name}`} onSave={(name) => update(status, { name })} />
            </div>
            <select
              aria-label={`Tipo de ${status.name}`}
              value={status.type}
              onChange={(e) => update(status, { type: e.target.value })}
              className="h-11 rounded-lg border sm:h-9 border-gray-200 bg-white px-2 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              {STATUS_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
            <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-9 sm:w-9" disabled={index === 0} onClick={() => moveUp(index)} aria-label={`Mover ${status.name} para cima`}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-9 sm:w-9" onClick={() => remove(status)} aria-label={`Excluir status ${status.name}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <AddForm placeholder="Novo status" onAdd={add} />
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
        O tipo Concluído conta no progresso do sprint e deixa de marcar a tarefa como atrasada.
      </p>
    </div>
  );
}

function ListsTab({ space, onSpaceChange }: Pick<Props, "space" | "onSpaceChange">) {
  async function rename(list: TaskListData, name: string) {
    const updated = await api<TaskListData>("PATCH", `lists/${list.id}`, { name });
    if (updated) {
      onSpaceChange((prev) => ({ ...prev, lists: prev.lists.map((l) => (l.id === list.id ? { ...l, name } : l)) }));
    }
    return updated;
  }

  async function add(name: string) {
    const created = await api<TaskListData>("POST", "lists", { spaceId: space.id, name });
    if (created) onSpaceChange((prev) => ({ ...prev, lists: [...prev.lists, { ...created, tasks: [] }] }));
    return created;
  }

  async function remove(list: TaskListData) {
    if (!(await api("DELETE", `lists/${list.id}`))) return;
    onSpaceChange((prev) => ({ ...prev, lists: prev.lists.filter((l) => l.id !== list.id) }));
    toast(`Lista ${list.name} excluída`);
  }

  return (
    <div>
      <ul className="flex flex-col gap-2">
        {space.lists.map((list) => (
          <li key={list.id} className="flex items-center gap-1.5">
            <NameInput value={list.name} label={`Nome da lista ${list.name}`} onSave={(name) => rename(list, name)} />
            <span className="w-20 shrink-0 text-right text-xs text-gray-500 dark:text-gray-400">
              {list.tasks.length} tarefa{list.tasks.length === 1 ? "" : "s"}
            </span>
            <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 sm:h-9 sm:w-9" onClick={() => remove(list)} aria-label={`Excluir lista ${list.name}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <AddForm placeholder="Nova lista" onAdd={add} />
    </div>
  );
}

export function SpaceSettingsDialog(props: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("general");
  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent title="Configurações do espaço">
        <div className="flex gap-1 border-b border-gray-100 px-4 dark:border-gray-800">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className={cn(
                "min-h-11 border-b-2 px-3 text-sm font-medium",
                tab === key
                  ? "border-violet-600 text-violet-700 dark:text-violet-300"
                  : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="p-6">
          {tab === "general" && <GeneralTab {...props} />}
          {tab === "statuses" && <StatusesTab {...props} />}
          {tab === "lists" && <ListsTab {...props} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
