"use client";

import { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { getMethodology, METHODOLOGIES } from "@/lib/methodologies";
import { cn } from "@/lib/utils";
import type { MethodologyType } from "@/types";
import { BOARDS } from "./boards";

const cardClass = "rounded-2xl bg-white px-4 py-3.5 text-left font-semibold shadow-[0_2px_0_rgb(28_27_51/0.12)] dark:bg-gray-800";

function Card({ title, autoFocus, onStep }: { title: string; autoFocus: boolean; onStep: (step: 1 | -1) => void }) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: title });
  return (
    <li>
      <button
        ref={setNodeRef}
        autoFocus={autoFocus}
        {...listeners}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          onStep(e.key === "ArrowRight" ? 1 : -1);
        }}
        className={cn(cardClass, "w-full cursor-grab select-none", isDragging && "opacity-40")}
      >
        {title}
      </button>
    </li>
  );
}

function Column({ index, name, count, children }: { index: number; name: string; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: index });
  return (
    <section
      ref={setNodeRef}
      aria-label={name}
      className={cn("rounded-3xl p-3 transition-colors sm:min-h-60", isOver ? "bg-white dark:bg-black/50" : "bg-white/55 dark:bg-black/25")}
    >
      <h2 className="flex justify-between px-2 pb-3 pt-1 text-lg font-bold">
        {name}
        <span className="opacity-70">{count}</span>
      </h2>
      <ul className="grid gap-2.5">{children}</ul>
    </section>
  );
}

const ctaClass = "inline-flex min-h-12 items-center rounded-full px-6 font-bold";

/** A abertura da página é um quadro de verdade, que muda com a metodologia escolhida. */
export function LiveBoard() {
  const [type, setType] = useState<MethodologyType>("kanban");
  const [columns, setColumns] = useState(BOARDS.kanban.columns);
  const [dragging, setDragging] = useState<string | null>(null);
  // Ao mudar de coluna o cartão é recriado, então o foco do teclado é devolvido a ele.
  const [lastStepped, setLastStepped] = useState<string | null>(null);
  const contextId = useId();
  const methodology = getMethodology(type);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } })
  );

  function choose(next: MethodologyType) {
    setLastStepped(null);
    setType(next);
    setColumns(BOARDS[next].columns);
  }

  function move(card: string, to: number) {
    setColumns((prev) => {
      if (!prev[to] || prev[to].cards.includes(card)) return prev;
      return prev.map((column, index) => {
        if (index === to) return { ...column, cards: [...column.cards, card] };
        return { ...column, cards: column.cards.filter((other) => other !== card) };
      });
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    if (over) move(String(active.id), Number(over.id));
  }

  return (
    <>
      <section className={cn("transition-colors duration-300", methodology.surface)}>
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="max-w-[12ch] text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
            Pegue uma tarefa e mova
          </h1>
          <div className="mb-8 mt-6 flex flex-wrap items-center justify-between gap-5">
            <p className="max-w-[40ch] text-lg font-medium sm:text-xl">{BOARDS[type].pitch}</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/demo" className={cn(ctaClass, "bg-brand text-brand-fg hover:bg-brand/85")}>Testar sem cadastro</Link>
              <Link href="/register" className={cn(ctaClass, "bg-white/55 hover:bg-white/80 dark:bg-black/25 dark:hover:bg-black/40")}>Criar conta</Link>
            </div>
          </div>

          <DndContext
            id={contextId}
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={({ active }) => setDragging(String(active.id))}
            onDragCancel={() => setDragging(null)}
            onDragEnd={handleDragEnd}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              {columns.map((column, index) => (
                <Column key={column.name} index={index} name={column.name} count={column.cards.length}>
                  {column.cards.map((card) => (
                    <Card
                      key={card}
                      title={card}
                      autoFocus={card === lastStepped}
                      onStep={(step) => {
                        setLastStepped(card);
                        move(card, index + step);
                      }}
                    />
                  ))}
                </Column>
              ))}
            </div>
            <DragOverlay>{dragging && <div className={cn(cardClass, "-rotate-2 cursor-grabbing shadow-xl")}>{dragging}</div>}</DragOverlay>
          </DndContext>
          <p className="mt-3 font-medium">Arraste um cartão, ou selecione e use as setas.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="mb-5 text-3xl font-bold sm:text-4xl">Cada time com o seu método</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {METHODOLOGIES.map((option) => (
            <button
              key={option.type}
              onClick={() => choose(option.type)}
              aria-pressed={option.type === type}
              className={cn(
                "flex min-h-36 flex-col justify-between gap-5 rounded-3xl p-4 text-left last:col-span-2 lg:last:col-span-1",
                option.surface,
                option.type === type && "outline-4 -outline-offset-4 outline-brand"
              )}
            >
              <span className="font-display text-xl font-bold leading-tight">{option.label}</span>
              <span className="text-sm font-medium">{option.desc}</span>
            </button>
          ))}
        </div>
        <Image
          key={type}
          src={`/telas/${type}.png`}
          alt={`Tela de ${methodology.label} no Stride`}
          width={1280}
          height={800}
          sizes="(min-width: 1152px) 1104px, 100vw"
          className="mt-6 w-full rounded-3xl border border-gray-200 dark:border-gray-700"
        />
      </section>
    </>
  );
}
