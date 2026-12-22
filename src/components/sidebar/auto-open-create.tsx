"use client";

import { useRouter } from "next/navigation";
import { CreateSpaceDialog } from "@/components/sidebar/create-space-dialog";
import type { MethodologyType } from "@/types";

interface Props {
  workspaceSlug: string;
  methodology: MethodologyType;
}

export function AutoOpenCreate({ workspaceSlug, methodology }: Props) {
  const router = useRouter();
  return (
    <CreateSpaceDialog
      workspaceSlug={workspaceSlug}
      initialMethodology={methodology}
      onClose={() => router.replace(`/app/${workspaceSlug}`)}
    />
  );
}
