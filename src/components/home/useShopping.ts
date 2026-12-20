import { useSyncExternalStore } from "react";
import { products } from "./products";
export const finishes = ["Black", "Graphite"];
export type Line = { id: string; finish: string; quantity: number };
type Selection = { lines: Line[]; saved: string[] };
const key = "burneeys.shopping.v1";
const empty: Selection = { lines: [], saved: [] };
let current = empty,
  loaded = false;
const listeners = new Set<() => void>();
const valid = (id: string) => products.some((p) => p.id === id);
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    current = {
      saved: Array.isArray(data?.saved)
        ? Array.from(new Set<string>(data.saved.filter(valid)))
        : [],
      lines: Array.isArray(data?.lines)
        ? data.lines.filter(
            (l: Line) =>
              valid(l?.id) &&
              finishes.includes(l.finish) &&
              Number.isSafeInteger(l.quantity) &&
              l.quantity > 0,
          )
        : [],
    };
  } catch {
    current = empty;
  }
  loaded = true;
}
function sync(e: StorageEvent) {
  if (e.key === key || e.key === null) {
    load();
    listeners.forEach((fn) => fn());
  }
}
function subscribe(fn: () => void) {
  if (!loaded) load();
  if (!listeners.size) window.addEventListener("storage", sync);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) window.removeEventListener("storage", sync);
  };
}
function patch(change: Partial<Selection>, message = "") {
  current = { ...current, ...change };
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    message += " Changes are only available in this tab.";
  }
  listeners.forEach((fn) => fn());
  if (message)
    window.dispatchEvent(
      new CustomEvent("burneeys:notice", { detail: message }),
    );
}
function merge(lines: Line[], item: Line) {
  const match = lines.find((l) => l.id === item.id && l.finish === item.finish);
  return match
    ? lines.map((l) =>
        l === match ? { ...l, quantity: l.quantity + item.quantity } : l,
      )
    : [...lines, item];
}
function add(id: string, finish = "Black", quantity = 1) {
  const title = products.find((p) => p.id === id)?.title;
  if (
    !title ||
    !finishes.includes(finish) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  )
    return;
  patch(
    { lines: merge(current.lines, { id, finish, quantity }) },
    quantity + " × " + title + " added to cart",
  );
}
function remove(line: Line, save = false) {
  patch({
    lines: current.lines.filter((l) => l !== line),
    saved: save
      ? [line.id, ...current.saved.filter((x) => x !== line.id)]
      : current.saved,
  });
}
function change(line: Line, finish: string, quantity: number) {
  if (
    !current.lines.includes(line) ||
    quantity < 1 ||
    !finishes.includes(finish)
  )
    return;
  const next = { ...line, finish, quantity };
  patch({
    lines:
      finish === line.finish
        ? current.lines.map((l) => (l === line ? next : l))
        : merge(
            current.lines.filter((l) => l !== line),
            next,
          ),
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
    add,
    remove,
    change,
    toggleSaved: (id: string) =>
      patch({
        saved: current.saved.includes(id)
          ? current.saved.filter((x) => x !== id)
          : [id, ...current.saved],
      }),
  };
}
export type Shopping = ReturnType<typeof useShopping>;
