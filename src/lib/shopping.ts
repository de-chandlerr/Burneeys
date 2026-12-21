import { products } from "../components/home/products";
export const finishes = ["Black", "Graphite"];
export type Line = { id: string; finish: string; quantity: number };
export type Selection = { saved: string[]; lines: Line[] };
export const empty: Selection = { saved: [], lines: [] };
export type Edit =
  | { kind: "save"; id: string; saved: boolean }
  | { kind: "add"; line: Line }
  | { kind: "remove"; line: Line; save: boolean }
  | { kind: "change"; line: Line; finish: string; delta: number }
  | { kind: "import"; batch: string; items: Selection };
export const validId = (id: unknown): id is string =>
  products.some((p) => p.id === id);
const quantity = (n: number) => Number.isInteger(n) && n > 0 && n <= 2147483647;
export function validLine(l: Line) {
  return validId(l?.id) && finishes.includes(l.finish) && quantity(l.quantity);
}
export function validEdit(e: Edit) {
  switch (e?.kind) {
    case "save":
      return validId(e.id) && typeof e.saved === "boolean";
    case "add":
      return validLine(e.line);
    case "remove":
      return validLine(e.line) && typeof e.save === "boolean";
    case "change":
      return (
        validLine(e.line) &&
        finishes.includes(e.finish) &&
        Number.isInteger(e.delta) &&
        quantity(e.line.quantity + e.delta)
      );
    case "import":
      return (
        typeof e.batch === "string" &&
        /^[a-f0-9-]{36}$/i.test(e.batch) &&
        Array.isArray(e.items?.saved) &&
        e.items.saved.every(validId) &&
        Array.isArray(e.items?.lines) &&
        e.items.lines.every(validLine)
      );
    default:
      return false;
  }
}
export const same = (a: Line, b: Line) =>
  a.id === b.id && a.finish === b.finish;
function add(lines: Line[], item: Line) {
  const existing = lines.find((x) => same(x, item));
  if (!existing) return [...lines, item];
  const total = existing.quantity + item.quantity;
  if (!quantity(total)) throw new RangeError("Quantity too large");
  return lines.map((x) => (x === existing ? { ...x, quantity: total } : x));
}
export function apply(state: Selection, e: Edit): Selection {
  const { saved, lines } = state;
  switch (e.kind) {
    case "import":
      return {
        saved: [...new Set([...e.items.saved, ...saved])],
        lines: e.items.lines.reduce(add, lines),
      };
    case "save":
      return {
        lines,
        saved: e.saved
          ? [e.id, ...saved.filter((x) => x !== e.id)]
          : saved.filter((x) => x !== e.id),
      };
    case "add":
      return { saved, lines: add(lines, e.line) };
    case "remove":
      return {
        lines: lines.filter((x) => !same(x, e.line)),
        saved: e.save
          ? [e.line.id, ...saved.filter((x) => x !== e.line.id)]
          : saved,
      };
    case "change": {
      const old = lines.find((x) => same(x, e.line));
      if (!old) return state;
      const next = {
        ...old,
        finish: e.finish,
        quantity: Math.max(1, old.quantity + e.delta),
      };
      if (!quantity(next.quantity)) throw new RangeError("Quantity too large");
      return {
        saved,
        lines:
          old.finish === e.finish
            ? lines.map((x) => (x === old ? next : x))
            : add(
                lines.filter((x) => x !== old),
                next,
              ),
      };
    }
  }
}
