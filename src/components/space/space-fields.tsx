import { Input } from "@/components/ui/input";
import { METHODOLOGIES } from "@/lib/methodologies";
import { cn } from "@/lib/utils";
import type { MethodologyType } from "@/types";

const ICONS = ["📁", "🚀", "💡", "🛠️", "📊", "🎨", "⚙️", "📢", "🧪", "🏆", "🔥", "💎"];

export interface SpaceValues {
  name: string;
  icon: string;
  methodologyType: MethodologyType;
}

interface Props {
  values: SpaceValues;
  onChange: (change: Partial<SpaceValues>) => void;
}

const legendClass = "mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-200";

/** Campos em comum entre criar e configurar um espaço. */
export function SpaceFields({ values, onChange }: Props) {
  return (
    <>
      <div>
        <label htmlFor="space-name" className={cn("block", legendClass)}>Nome</label>
        <Input id="space-name" value={values.name} onChange={(e) => onChange({ name: e.target.value })} maxLength={80} required />
      </div>

      <fieldset>
        <legend className={legendClass}>Ícone</legend>
        <div className="flex flex-wrap gap-1">
          {ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              aria-label={`Ícone ${icon}`}
              aria-pressed={values.icon === icon}
              onClick={() => onChange({ icon })}
              className={cn(
                "h-10 w-10 rounded-lg text-lg hover:bg-gray-100 dark:hover:bg-gray-800",
                values.icon === icon && "bg-violet-50 ring-2 ring-violet-500 dark:bg-violet-900/30"
              )}
            >
              {icon}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legendClass}>Metodologia</legend>
        <div className="flex flex-col gap-1.5">
          {METHODOLOGIES.map(({ type, emoji, label, desc }) => {
            const selected = values.methodologyType === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ methodologyType: type })}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
                  selected
                    ? "border-violet-400 bg-violet-50 dark:border-violet-600 dark:bg-violet-900/20"
                    : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                )}
              >
                <span className="text-lg">{emoji}</span>
                <span>
                  <span className="block text-sm font-medium text-gray-800 dark:text-gray-100">{label}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">{desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
