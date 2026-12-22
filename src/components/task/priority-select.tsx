import { PRIORITIES } from "@/components/ui/badge";
import { Select, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Priority } from "@/types";

export function PrioritySelect({ value, onChange }: { value: Priority; onChange: (value: Priority) => void }) {
  return (
    <Select label="Prioridade" value={value} onValueChange={(v) => onChange(v as Priority)}>
      {Object.entries(PRIORITIES).map(([key, { label, dot }]) => (
        <SelectItem key={key} value={key}>
          <span className="flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full", dot)} />
            {label}
          </span>
        </SelectItem>
      ))}
    </Select>
  );
}
