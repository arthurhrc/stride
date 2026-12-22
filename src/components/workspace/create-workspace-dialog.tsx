"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";

export function CreateWorkspaceDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const workspace = await api<{ slug: string }>("POST", "workspaces", { name });
    if (!workspace) {
      setLoading(false);
      return;
    }
    onClose();
    router.push(`/app/${workspace.slug}/welcome`);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Novo workspace" className="max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4 p-6">
          <div>
            <label htmlFor="workspace-name" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">Nome</label>
            <Input id="workspace-name" placeholder="Minha empresa" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required />
          </div>
          <div className="flex justify-end gap-2">
            <DialogClose><Button type="button" variant="secondary">Cancelar</Button></DialogClose>
            <Button type="submit" disabled={loading || name.trim().length < 2}>{loading ? "Criando..." : "Criar workspace"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
