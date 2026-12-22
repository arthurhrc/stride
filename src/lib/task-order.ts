/** Recoloca `id` antes de `beforeId`, ou no fim quando não há referência. */
export function placeBefore(ids: string[], id: string, beforeId: string | null) {
  const rest = ids.filter((other) => other !== id);
  const index = beforeId === null ? -1 : rest.indexOf(beforeId);
  if (index === -1) return [...rest, id];
  return [...rest.slice(0, index), id, ...rest.slice(index)];
}
