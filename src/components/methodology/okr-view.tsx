"use client";

import { useState } from "react";
import { Plus, ChevronDown, ChevronRight, Target, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { confirmAction, toast } from "@/components/ui/feedback";
import type { ObjectiveData, KeyResultData, SpaceWithData, UserSummary } from "@/types";

interface Props {
  space: SpaceWithData;
  members: UserSummary[];
  currentUser: UserSummary;
  onSpaceChange: (change: (prev: SpaceWithData) => SpaceWithData) => void;
}

const STATUS_CONFIG = {
  on_track: { label: "No prazo", color: "bg-emerald-100 text-emerald-700" },
  at_risk: { label: "Em risco", color: "bg-amber-100 text-amber-700" },
  off_track: { label: "Atrasado", color: "bg-red-100 text-red-700" },
  done: { label: "Concluído", color: "bg-violet-100 text-violet-700" },
};

function krProgress({ current, target }: KeyResultData) {
  if (target <= 0) return 0;
  return Math.round(Math.min(Math.max(current / target, 0), 1) * 100);
}

function calcProgress(keyResults: KeyResultData[]) {
  if (!keyResults.length) return 0;
  return Math.round(keyResults.reduce((sum, kr) => sum + krProgress(kr), 0) / keyResults.length);
}

/** Aceita vírgula ou ponto como separador decimal. */
function parseNumber(value: string) {
  return value.trim() ? Number(value.trim().replace(",", ".")) : NaN;
}

const formatNumber = (value: number) => value.toLocaleString("pt-BR");

function ProgressBar({ value, color }: { value: number; color?: string }) {
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${value}%`, backgroundColor: color || "#6366f1" }}
      />
    </div>
  );
}

function KeyResultRow({
  kr,
  onUpdate,
  onDelete,
}: {
  kr: KeyResultData;
  onUpdate: (updated: KeyResultData) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [current, setCurrent] = useState(String(kr.current));
  const progress = krProgress(kr);

  async function saveCurrent() {
    setEditing(false);
    const value = parseNumber(current);
    if (Number.isNaN(value) || value < 0 || value === kr.current) {
      setCurrent(String(kr.current));
      return;
    }
    const updated = await api<KeyResultData>("PATCH", `key-results/${kr.id}`, { current: value });
    if (updated) onUpdate(updated);
    else setCurrent(String(kr.current));
  }

  async function deleteKr() {
    const ok = await confirmAction({
      title: "Excluir resultado-chave?",
      description: `"${kr.title}" será apagado.`,
      action: "Excluir",
      danger: true,
    });
    if (ok && (await api("DELETE", `key-results/${kr.id}`))) onDelete(kr.id);
  }

  return (
    <div className="group flex items-center gap-3 py-2 pl-8 pr-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
      <div className="h-1.5 w-1.5 rounded-full bg-gray-300 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-700 dark:text-gray-200 break-words">{kr.title}</p>
        <div className="mt-1 flex items-center gap-2">
          <ProgressBar value={progress} color={progress >= 80 ? "#22c55e" : progress >= 50 ? "#f59e0b" : "#ef4444"} />
          <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0 min-w-16 text-right">
            {editing ? (
              <input
                className="w-14 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-1 py-0.5 text-xs text-right"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                onBlur={saveCurrent}
                inputMode="decimal"
                aria-label={`Valor atual de ${kr.title}`}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                autoFocus
              />
            ) : (
              <button onClick={() => setEditing(true)} aria-label={`Atualizar ${kr.title}`} className="min-h-9 hover:text-violet-600 sm:min-h-0">
                {formatNumber(kr.current)}/{formatNumber(kr.target)}{kr.unit}
              </button>
            )}
          </span>
        </div>
      </div>
      <button onClick={deleteKr} aria-label={`Excluir ${kr.title}`} className="flex h-10 w-8 items-center justify-center text-gray-400 hover:text-red-500 transition-opacity md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ObjectiveCard({
  objective,
  onUpdate,
  onDelete,
}: {
  objective: ObjectiveData;
  onUpdate: (obj: ObjectiveData) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [addingKr, setAddingKr] = useState(false);
  const [krTitle, setKrTitle] = useState("");
  const [krTarget, setKrTarget] = useState("100");
  const [krUnit, setKrUnit] = useState("%");
  const progress = calcProgress(objective.keyResults);
  const statusCfg = STATUS_CONFIG[objective.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.on_track;

  async function addKeyResult(e: React.FormEvent) {
    e.preventDefault();
    const target = parseNumber(krTarget);
    if (!(target > 0)) {
      toast("A meta precisa ser um número maior que zero", "error");
      return;
    }
    const created = await api<KeyResultData>("POST", "key-results", {
      objectiveId: objective.id, title: krTitle, target, unit: krUnit,
    });
    if (!created) return;
    onUpdate({ ...objective, keyResults: [...objective.keyResults, created] });
    setKrTitle("");
    setKrTarget("100");
    setKrUnit("%");
    setAddingKr(false);
  }

  function updateKr(updated: KeyResultData) {
    onUpdate({ ...objective, keyResults: objective.keyResults.map((k) => (k.id === updated.id ? updated : k)) });
  }

  function deleteKr(id: string) {
    onUpdate({ ...objective, keyResults: objective.keyResults.filter((k) => k.id !== id) });
  }

  async function cycleStatus() {
    const statuses = ["on_track", "at_risk", "off_track", "done"];
    const next = statuses[(statuses.indexOf(objective.status) + 1) % statuses.length];
    if (await api("PATCH", `objectives/${objective.id}`, { status: next })) onUpdate({ ...objective, status: next });
  }

  async function deleteObjective() {
    const ok = await confirmAction({
      title: "Excluir este objetivo?",
      description: `"${objective.title}" e seus resultados-chave serão apagados.`,
      action: "Excluir",
      danger: true,
    });
    if (ok && (await api("DELETE", `objectives/${objective.id}`))) onDelete(objective.id);
  }

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <button onClick={() => setExpanded((e) => !e)} aria-label={expanded ? "Recolher" : "Expandir"} aria-expanded={expanded} className="flex h-10 w-6 items-center justify-center text-gray-400 hover:text-gray-600 shrink-0">
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>

        <Target className="h-4 w-4 text-violet-500 shrink-0" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 break-words min-w-0">{objective.title}</h3>
            <button
              onClick={cycleStatus}
              title="Mudar status"
              className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium cursor-pointer", statusCfg.color)}
            >
              {statusCfg.label}
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <ProgressBar value={progress} />
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">{progress}%</span>
          </div>
        </div>

        {objective.owner && (
          <Avatar name={objective.owner.name} color={objective.owner.avatarColor} size="sm" />
        )}

        <button onClick={deleteObjective} aria-label="Excluir objetivo" className="flex h-10 w-8 items-center justify-center text-gray-400 hover:text-red-500 transition-colors">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 dark:border-gray-700 pb-2">
          {objective.keyResults.map((kr) => (
            <KeyResultRow key={kr.id} kr={kr} onUpdate={updateKr} onDelete={deleteKr} />
          ))}

          {addingKr ? (
            <form onSubmit={addKeyResult} className="flex flex-wrap items-center gap-2 px-3 py-2 sm:pl-8">
              <input
                aria-label="Resultado-chave"
                required
                maxLength={255}
                value={krTitle}
                onChange={(e) => setKrTitle(e.target.value)}
                placeholder="Resultado-chave..."
                className="min-w-0 flex-1 basis-48 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-1.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 placeholder:text-gray-400"
                autoFocus
              />
              <input
                value={krTarget}
                onChange={(e) => setKrTarget(e.target.value)}
                placeholder="Meta"
                aria-label="Meta"
                inputMode="decimal"
                className="w-16 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1.5 text-sm text-right outline-none focus:border-violet-500"
              />
              <input
                value={krUnit}
                onChange={(e) => setKrUnit(e.target.value)}
                placeholder="%"
                aria-label="Unidade"
                maxLength={12}
                className="w-12 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1.5 text-sm outline-none focus:border-violet-500"
              />
              <Button type="submit">Adicionar</Button>
              <Button type="button" variant="ghost" onClick={() => setAddingKr(false)}>Cancelar</Button>
            </form>
          ) : (
            <button
              onClick={() => setAddingKr(true)}
              className="flex min-h-11 items-center gap-2 pl-4 pr-3 text-sm text-gray-500 dark:text-gray-400 sm:min-h-9 sm:pl-10 hover:text-violet-600 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar resultado-chave
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function OkrView({ space, members, currentUser, onSpaceChange }: Props) {
  const { objectives } = space;
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [ownerId, setOwnerId] = useState(currentUser.id);

  function setObjectives(change: (prev: ObjectiveData[]) => ObjectiveData[]) {
    onSpaceChange((prev) => ({ ...prev, objectives: change(prev.objectives) }));
  }

  async function createObjective(e: React.FormEvent) {
    e.preventDefault();
    const created = await api<ObjectiveData>("POST", "objectives", { spaceId: space.id, title, ownerId });
    if (!created) return;
    setObjectives((prev) => [...prev, created]);
    setTitle("");
    setAdding(false);
  }

  function updateObjective(obj: ObjectiveData) {
    setObjectives((prev) => prev.map((o) => (o.id === obj.id ? obj : o)));
  }

  function deleteObjective(id: string) {
    setObjectives((prev) => prev.filter((o) => o.id !== id));
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 px-4 py-2.5 sm:px-6">
        <div>
          <p className="text-xs text-gray-400 font-medium">
            {objectives.length} objetivo{objectives.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button size="sm" onClick={() => setAdding(true)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Novo objetivo
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {adding && (
          <form onSubmit={createObjective} className="mb-4 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-900/20 p-4 flex flex-col gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Título do objetivo"
              required
              maxLength={255}
              placeholder="Título do objetivo..."
              className="rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 placeholder:text-gray-400"
              autoFocus
            />
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="objective-owner" className="text-xs text-gray-500 dark:text-gray-400 shrink-0">Responsável:</label>
              <select
                id="objective-owner"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1.5 text-sm outline-none focus:border-violet-500"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <Button type="submit">Criar</Button>
              <Button type="button" variant="ghost" onClick={() => setAdding(false)}>Cancelar</Button>
            </div>
          </form>
        )}

        {objectives.length === 0 && !adding && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Target className="h-12 w-12 text-gray-200 mb-3" />
            <h3 className="text-lg font-semibold text-gray-400 dark:text-gray-500">Nenhum objetivo criado</h3>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Comece criando um objetivo e adicione resultados-chave para medir o progresso.</p>
            <Button className="mt-4" onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4 mr-1" /> Criar primeiro objetivo
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {objectives.map((obj) => (
            <ObjectiveCard key={obj.id} objective={obj} onUpdate={updateObjective} onDelete={deleteObjective} />
          ))}
        </div>
      </div>
    </div>
  );
}
