"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { api } from "@/lib/client";
import { SpaceFields, type SpaceValues } from "./space-fields";
import type { MethodologyType } from "@/types";

interface Props {
  workspaceSlug: string;
  onClose: () => void;
  initialMethodology?: MethodologyType;
}

export function CreateSpaceDialog({ workspaceSlug, onClose, initialMethodology = "kanban" }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<SpaceValues>({ name: "", icon: "📁", methodologyType: initialMethodology });
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const space = await api<{ id: string }>("POST", "spaces", { ...values, workspaceSlug });
    if (!space) {
      setLoading(false);
      return;
    }
    onClose();
    router.push(`/app/${workspaceSlug}/${space.id}`);
    router.refresh();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Novo espaço" className="max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4 p-6">
          <SpaceFields values={values} onChange={(change) => setValues((prev) => ({ ...prev, ...change }))} />
          <div className="flex justify-end gap-2 pt-1">
            <DialogClose><Button type="button" variant="secondary">Cancelar</Button></DialogClose>
            <Button type="submit" disabled={loading || !values.name.trim()}>
              {loading ? "Criando..." : "Criar espaço"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
