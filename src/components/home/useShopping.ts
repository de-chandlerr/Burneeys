import { useSyncExternalStore } from "react";
type Selections = { cart: string[]; saved: string[] };
const empty: Selections = { cart: [], saved: [] };
// Tab-local preview state shared across client-side routes. Refresh clears it.
let current = empty;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function toggle(key: keyof Selections, id: string) {
  const list = current[key];
  current = {
    ...current,
    [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
  };
  listeners.forEach((fn) => fn());
}
export function useShopping() {
  const data = useSyncExternalStore(
    subscribe,
    () => current,
    () => empty,
  );
  return {
    ...data,
    toggleSaved: (id: string) => toggle("saved", id),
    toggleCart: (id: string) => toggle("cart", id),
  };
}
export type Shopping = ReturnType<typeof useShopping>;
