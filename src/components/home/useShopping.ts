import { useSyncExternalStore } from "react";
type Line = { id: string; finish: string; quantity: number };
type Selections = { lines: Line[]; saved: string[] };
const empty: Selections = { lines: [], saved: [] };
let current = empty;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function patch(change: Partial<Selections>) {
  current = { ...current, ...change };
  listeners.forEach((fn) => fn());
}
function add(id: string, finish: string, quantity: number) {
  const found = current.lines.find((l) => l.id === id && l.finish === finish);
  patch({
    lines: found
      ? current.lines.map((l) =>
          l === found ? { ...l, quantity: l.quantity + quantity } : l,
        )
      : [...current.lines, { id, finish, quantity }],
  });
}
export function useShopping() {
  const data = useSyncExternalStore(
    subscribe,
    () => current,
    () => empty,
  );
  return {
    ...data,
    cart: data.lines.map((l) => l.id),
    add,
    toggleSaved: (id: string) =>
      patch({
        saved: current.saved.includes(id)
          ? current.saved.filter((x) => x !== id)
          : [...current.saved, id],
      }),
    toggleCart: (id: string) =>
      current.lines.some((l) => l.id === id)
        ? patch({ lines: current.lines.filter((l) => l.id !== id) })
        : add(id, "Black", 1),
  };
}
export type Shopping = ReturnType<typeof useShopping>;
