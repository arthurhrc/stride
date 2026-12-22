"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { confirmAction, toast } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";
import type { UserSummary } from "@/types";

interface Props {
  workspaceId: string;
  currentUserId: string;
  canInvite: boolean;
  members: { role: string; user: UserSummary }[];
}

export function MembersSection({ workspaceId, currentUserId, canInvite, members }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const isOwner = members.some((m) => m.user.id === currentUserId && m.role === "owner");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const added = await api<{ user: UserSummary }>("POST", `workspaces/${workspaceId}/members`, { email });
    setSaving(false);
    if (!added) return;
    setEmail("");
    toast(`${added.user.name} agora participa do workspace`);
    router.refresh();
  }

  async function remove(user: UserSummary) {
    const leaving = user.id === currentUserId;
    const ok = await confirmAction({
      title: leaving ? "Sair deste workspace?" : `Remover ${user.name}?`,
      description: leaving
        ? "Você perde o acesso aos espaços e deixa de ser responsável pelas suas tarefas."
        : "A pessoa perde o acesso e deixa de ser responsável pelas tarefas dela.",
      action: leaving ? "Sair" : "Remover",
      danger: true,
    });
    if (!ok || !(await api("DELETE", `workspaces/${workspaceId}/members/${user.id}`))) return;
    if (leaving) router.push("/app");
    router.refresh();
  }

  return (
    <section className="mt-10 max-w-xl">
      <h2 className="mb-3 font-semibold text-gray-900 dark:text-gray-100">Membros</h2>
      <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 dark:divide-gray-700 dark:border-gray-700">
        {members.map(({ role, user }) => (
          <li key={user.id} className="flex min-h-14 items-center gap-3 px-4">
            <Avatar name={user.name} color={user.avatarColor} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                {user.name}{user.id === currentUserId && " (você)"}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{role === "owner" ? "Dono" : "Membro"}</p>
            </div>
            {role !== "owner" && (isOwner || user.id === currentUserId) && (
              <Button variant="ghost" onClick={() => remove(user)}>
                {user.id === currentUserId ? "Sair" : "Remover"}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {isOwner && canInvite && (
        <form onSubmit={add} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Input type="email" aria-label="E-mail da pessoa" placeholder="E-mail de quem já tem conta no Stride" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 sm:h-9" />
          <Button type="submit" disabled={saving || !email.trim()} className="h-11 shrink-0 sm:h-9">Adicionar membro</Button>
        </form>
      )}
    </section>
  );
}
