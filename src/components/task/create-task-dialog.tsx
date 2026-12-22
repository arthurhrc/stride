"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectItem } from "@/components/ui/select";
import { UserSelect } from "@/components/ui/user-select";
import { api } from "@/lib/client";
import type { Priority, SpaceWithData, TaskData, UserSummary } from "@/types";
import { PrioritySelect } from "./priority-select";
import { StatusSelect } from "./status-select";

export interface TaskDefaults {
  statusId?: string;
  sprintId?: string | null;
}

interface Props {
  space: SpaceWithData;
  members: UserSummary[];
  defaults: TaskDefaults;
  onClose: () => void;
  onCreated: (task: TaskData) => void;
}

const labelClass = "text-sm font-medium text-gray-700 dark:text-gray-200";

export function CreateTaskDialog({ space, members, defaults, onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [listId, setListId] = useState(space.lists[0]?.id ?? "");
  const [statusId, setStatusId] = useState(defaults.statusId ?? space.statuses[0]?.id ?? "");
  const [priority, setPriority] = useState<Priority>("normal");
  const [assigneeId, setAssigneeId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const task = await api<TaskData>("POST", "tasks", {
      title, listId, statusId, priority, assigneeId, dueDate, sprintId: defaults.sprintId ?? null,
    });
    setLoading(false);
    if (!task) return;
    onCreated(task);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Nova tarefa">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-title" className={labelClass}>Título</label>
            <Input id="task-title" placeholder="O que precisa ser feito?" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} autoFocus required />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>Lista</span>
              <Select label="Lista" value={listId} onValueChange={setListId}>
                {space.lists.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>Status</span>
              <StatusSelect statuses={space.statuses} value={statusId} onChange={setStatusId} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>Prioridade</span>
              <PrioritySelect value={priority} onChange={setPriority} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>Responsável</span>
              <UserSelect members={members} value={assigneeId} onChange={setAssigneeId} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-due" className={labelClass}>Prazo</label>
            <Input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <DialogClose>
              <Button type="button" variant="secondary">Cancelar</Button>
            </DialogClose>
            <Button type="submit" disabled={loading || !title.trim()}>
              {loading ? "Criando..." : "Criar tarefa"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
