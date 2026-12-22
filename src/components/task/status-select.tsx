import { Select, SelectItem } from "@/components/ui/select";
import type { TaskStatusData } from "@/types";

interface Props {
  statuses: TaskStatusData[];
  value: string;
  onChange: (statusId: string) => void;
}

export function StatusSelect({ statuses, value, onChange }: Props) {
  return (
    <Select label="Status" value={value} onValueChange={onChange}>
      {statuses.map((status) => (
        <SelectItem key={status.id} value={status.id}>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: status.color }} />
            {status.name}
          </span>
        </SelectItem>
      ))}
    </Select>
  );
}
