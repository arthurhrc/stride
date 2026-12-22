"use client";

import { useEffect, useRef, useState } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { X, Trash2, Send } from "lucide-react";
import { api } from "@/lib/client";
import { formatRelative, toDateInput } from "@/lib/dates";
import { taskPoints } from "@/lib/tasks";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { UserSelect } from "@/components/ui/user-select";
import type { SpaceWithData, TaskData, CommentData, UserSummary } from "@/types";
import { PrioritySelect } from "./priority-select";
import { StatusSelect } from "./status-select";

interface Props {
  task: TaskData;
  space: SpaceWithData;
  members: UserSummary[];
  currentUser: UserSummary;
  onClose: () => void;
  onUpdate: (task: TaskData) => void;
  onDelete: (taskId: string) => void;
}

type TaskChange = Partial<
  Pick<TaskData, "title" | "description" | "priority" | "dueDate" | "statusId" | "assigneeId" | "storyPoints">
>;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
      {children}
    </div>
  );
}

export function TaskDetailModal({ task, space, members, currentUser, onClose, onUpdate, onDelete }: Props) {
  const [comments, setComments] = useState<CommentData[] | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const queue = useRef<Promise<TaskData | null>>(Promise.resolve(null));
  const confirmed = useRef(task);

  useEffect(() => {
    let active = true;
    api<{ comments: CommentData[] }>("GET", `tasks/${task.id}`).then((data) => {
      if (!active) return;
      const loaded = data?.comments ?? [];
      // Um comentário enviado durante o carregamento pode não estar nesta resposta.
      setComments((prev) => [...loaded, ...(prev ?? []).filter((c) => !loaded.some((l) => l.id === c.id))]);
    });
    return () => { active = false; };
  }, [task.id]);

  // Mostra a mudança na hora e volta ao valor anterior se a gravação falhar.
  async function save(change: TaskChange) {
    const status = space.statuses.find((s) => s.id === change.statusId) ?? task.status;
    const assignee =
      change.assigneeId === undefined ? task.assignee : members.find((m) => m.id === change.assigneeId) ?? null;
    onUpdate({ ...task, ...change, status, assignee });

    // Em fila, a última resposta sempre inclui as mudanças anteriores; as outras são ignoradas.
    const request = queue.current.then(() => api<TaskData>("PATCH", `tasks/${task.id}`, change));
    queue.current = request;
    const updated = await request;
    if (updated) confirmed.current = updated;
    if (queue.current === request) onUpdate(confirmed.current);
    return updated;
  }

  async function saveTitle() {
    const next = title.trim();
    if (next === task.title) return;
    if (!next || !(await save({ title: next }))) setTitle(task.title);
  }

  function saveDescription() {
    if (description !== (task.description ?? "")) save({ description });
  }

  async function handleDelete() {
    const ok = await confirmAction({
      title: "Excluir esta tarefa?",
      description: `"${task.title}" e seus comentários serão apagados.`,
      action: "Excluir",
      danger: true,
    });
    if (ok && (await api("DELETE", `tasks/${task.id}`))) onDelete(task.id);
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const created = await api<CommentData>("POST", `tasks/${task.id}/comments`, { content: comment });
    setSubmitting(false);
    if (!created) return;
    setComments((prev) => [...(prev ?? []), created]);
    setComment("");
    const _count = { comments: (task._count?.comments ?? 0) + 1 };
    confirmed.current = { ...confirmed.current, _count };
    onUpdate({ ...task, _count });
  }

  // Esc fecha o painel sem tirar o foco do campo, então a descrição é salva aqui.
  function handleClose() {
    saveDescription();
    onClose();
  }

  return (
    <RadixDialog.Root open onOpenChange={(open) => !open && handleClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <RadixDialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-white shadow-2xl outline-none dark:bg-gray-900"
        >
          <RadixDialog.Title className="sr-only">{task.title}</RadixDialog.Title>
          <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 px-4 py-3 sm:px-6">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: task.status.color }} />
            <span className="mr-auto text-sm font-medium text-gray-500 dark:text-gray-400">{task.status.name}</span>
            <Button variant="ghost" size="icon" onClick={handleDelete} aria-label="Excluir tarefa" className="h-11 w-11 text-red-500 hover:text-red-600">
              <Trash2 className="h-4 w-4" />
            </Button>
            <RadixDialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Fechar" className="h-11 w-11">
                <X className="h-4 w-4" />
              </Button>
            </RadixDialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            <input
              aria-label="Título"
              maxLength={255}
              className="w-full rounded-lg bg-transparent py-1 text-xl font-bold text-gray-900 dark:text-gray-100 outline-none hover:bg-gray-50 dark:hover:bg-gray-800 focus:ring-2 focus:ring-brand/40"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            />
            <textarea
              aria-label="Descrição"
              maxLength={5000}
              className="mt-2 field-sizing-content min-h-20 w-full resize-none rounded-lg bg-transparent py-1.5 text-sm text-gray-700 dark:text-gray-300 outline-none placeholder:text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 focus:ring-2 focus:ring-brand/40"
              placeholder="Adicionar descrição..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={saveDescription}
            />

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <StatusSelect statuses={space.statuses} value={task.statusId} onChange={(statusId) => save({ statusId })} />
              </Field>
              <Field label="Prioridade">
                <PrioritySelect value={task.priority} onChange={(priority) => save({ priority })} />
              </Field>
              <Field label="Responsável">
                <UserSelect members={members} value={task.assigneeId ?? null} onChange={(assigneeId) => save({ assigneeId })} />
              </Field>
              <Field label="Prazo">
                <Input
                  key={task.dueDate}
                  type="date"
                  aria-label="Prazo"
                  defaultValue={toDateInput(task.dueDate)}
                  onBlur={(e) => {
                    if (e.target.value !== toDateInput(task.dueDate)) save({ dueDate: e.target.value || null });
                  }}
                />
              </Field>
              {space.methodologyType === "scrum" && (
                <Field label="Story points">
                  <Input
                    key={task.storyPoints}
                    type="number"
                    min={0}
                    max={100}
                    aria-label="Story points"
                    placeholder={`${taskPoints({ ...task, storyPoints: null })} (pela prioridade)`}
                    defaultValue={task.storyPoints ?? ""}
                    onBlur={(e) => {
                      const next = e.target.value === "" ? null : Math.round(e.target.valueAsNumber);
                      if (next !== (task.storyPoints ?? null)) save({ storyPoints: next });
                    }}
                  />
                </Field>
              )}
            </div>

            <h3 className="mb-4 mt-8 text-sm font-semibold text-gray-900 dark:text-gray-100">Comentários</h3>
            {comments === null && <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Carregando...</p>}
            {comments?.length === 0 && <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Nenhum comentário ainda.</p>}
            {comments?.map((c) => (
              <div key={c.id} className="mb-4 flex gap-3">
                <Avatar name={c.user.name} color={c.user.avatarColor} size="sm" className="mt-0.5" />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{c.user.name}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{formatRelative(c.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">{c.content}</p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submitComment} className="flex items-center gap-2 border-t border-gray-100 dark:border-gray-800 px-4 py-3 sm:px-6">
            <Avatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
            <Input
              aria-label="Novo comentário"
              placeholder="Escreva um comentário..."
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="h-11"
            />
            <Button type="submit" size="icon" aria-label="Enviar comentário" disabled={submitting || !comment.trim()} className="h-11 w-11 shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
