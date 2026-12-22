"use client";

import { useEffect, useRef } from "react";
import type { SpaceWithData } from "@/types";
import { getWriteState } from "./client";

const INTERVAL_MS = 10_000;
const IDLE_AFTER_MS = 5 * 60_000;

let dragging = false;

/** O quadro avisa quando há um cartão no ar, para a tela não mudar debaixo dele. */
export function setDragging(value: boolean) {
  dragging = value;
}

/** Digitar na busca não conta: ela só filtra e não guarda nada. */
function isEditing() {
  return !!document.activeElement?.matches("input:not([type=search]), textarea, select");
}

/**
 * Traz as mudanças de outras pessoas enquanto a aba está visível e em uso.
 * Nada é aplicado durante um arrasto, uma edição ou uma gravação: a resposta é descartada
 * e a próxima consulta traz o estado certo.
 */
export function useSpaceSync(spaceId: string, enabled: boolean, onChange: (space: SpaceWithData) => void) {
  const latest = useRef({ enabled, onChange });
  useEffect(() => {
    latest.current = { enabled, onChange };
  });

  useEffect(() => {
    let etag = "";
    let lastActivity = Date.now();
    let running = false;
    let active = true;

    const isIdle = () => Date.now() - lastActivity > IDLE_AFTER_MS;
    const canApply = () => active && latest.current.enabled && !dragging && !isEditing();

    async function sync() {
      if (running || isIdle() || document.hidden || !canApply()) return;
      const before = getWriteState();
      if (before.pending) return;

      running = true;
      try {
        const res = await fetch(`/api/spaces/${spaceId}`, { headers: etag ? { "If-None-Match": etag } : undefined });
        // 304: nada mudou desde a última consulta.
        if (res.status !== 200) return;
        const space: SpaceWithData = await res.json();
        const after = getWriteState();
        if (after.pending || after.finished !== before.finished || !canApply()) return;
        etag = res.headers.get("ETag") ?? "";
        latest.current.onChange(space);
      } catch {
        // Sem conexão: a próxima consulta resolve, sem interromper a pessoa.
      } finally {
        running = false;
      }
    }

    function handleActivity() {
      const wasIdle = isIdle();
      lastActivity = Date.now();
      if (wasIdle) sync();
    }
    function handleVisibility() {
      if (document.hidden) return;
      lastActivity = Date.now();
      sync();
    }

    const timer = setInterval(sync, INTERVAL_MS);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pointerdown", handleActivity);
    window.addEventListener("pointermove", handleActivity, { passive: true });
    window.addEventListener("keydown", handleActivity);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pointerdown", handleActivity);
      window.removeEventListener("pointermove", handleActivity);
      window.removeEventListener("keydown", handleActivity);
    };
  }, [spaceId]);
}
