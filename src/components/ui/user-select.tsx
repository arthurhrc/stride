import type { UserSummary } from "@/types";
import { Avatar } from "./avatar";
import { Select, SelectItem } from "./select";

// O Radix não aceita item com valor vazio.
const NOBODY = "ninguem";

interface Props {
  members: UserSummary[];
  value: string | null;
  onChange: (userId: string | null) => void;
}

export function UserSelect({ members, value, onChange }: Props) {
  return (
    <Select label="Responsável" value={value ?? NOBODY} onValueChange={(v) => onChange(v === NOBODY ? null : v)}>
      <SelectItem value={NOBODY}>Ninguém</SelectItem>
      {members.map((member) => (
        <SelectItem key={member.id} value={member.id}>
          <span className="flex items-center gap-2">
            <Avatar name={member.name} color={member.avatarColor} size="sm" />
            {member.name}
          </span>
        </SelectItem>
      ))}
    </Select>
  );
}
