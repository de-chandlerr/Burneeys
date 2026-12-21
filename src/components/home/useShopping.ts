"use client";
import { useSyncExternalStore } from "react";
import { products } from "./products";
import {
  apply,
  empty,
  finishes,
  validId,
  validEdit,
  validLine,
  type Line,
  type Edit,
  type Selection,
} from "../../lib/shopping";
export { finishes };
export type { Line };
const key = "burneeys.shopping.v1",
  url = "/api/shopping";
type Guest = Selection & { batch: string };
type Snapshot = Selection & { owner: string | null };
type Pending = {
  edit: Edit;
  owner: string | null | undefined;
  message: string;
};
let current = empty,
  base = empty,
  owner: string | null | undefined;
let memory: Guest | undefined;
const queue: Pending[] = [];
const listeners = new Set<() => void>();
let working = false,
  refresh = false,
  timer: number | undefined,
  channel: BroadcastChannel | undefined;
function notice(detail: string) {
  if (detail)
    window.dispatchEvent(new CustomEvent("burneeys:notice", { detail }));
}
// getRandomValues also works when testing from a phone over a local HTTP network.
function batchId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}
function readGuest(): Guest {
  if (memory) return memory;
  let raw;
  try {
    raw = JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    raw = null;
  }
  const batch =
    typeof raw?.batch === "string" && /^[a-f0-9-]{36}$/i.test(raw.batch)
      ? raw.batch
      : batchId();
  const data: Guest = {
    batch,
    saved: Array.isArray(raw?.saved)
      ? Array.from(new Set<string>(raw.saved.filter(validId)))
      : [],
    lines: Array.isArray(raw?.lines) ? raw.lines.filter(validLine) : [],
  };
  if (raw && raw.batch !== batch) writeGuest(data);
  return data;
}
function writeGuest(value: Guest) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    memory = undefined;
  } catch {
    memory = value;
    notice("Guest changes are only available in this tab.");
  }
}
function publish() {
  try {
    current = queue.reduce(
      (state, p) =>
        p.owner !== undefined && p.owner !== owner
          ? state
          : apply(state, p.edit),
      base,
    );
  } catch {
    // Another device may have changed a quantity while a local edit was pending.
    // Let the server validate it before displaying it.
    current = base;
  }
  listeners.forEach((fn) => fn());
}
async function send(edit?: Edit): Promise<Snapshot> {
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    ...(edit
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ owner, edit }),
          keepalive: true,
        }
      : {}),
  });
  if (!res.ok) throw new Error(String(res.status));
  const result = await res.json();
  if (
    result.owner !== null &&
    (typeof result.owner !== "string" ||
      !Array.isArray(result.lines) ||
      !Array.isArray(result.saved))
  )
    throw new Error("Invalid response");
  return result;
}
async function exclusive(fn: () => Promise<void>) {
  if (navigator.locks) await navigator.locks.request(key, fn);
  else await fn();
}
async function sync() {
  let data = await send();
  if (owner !== data.owner) {
    owner = data.owner;
    base = empty;
    publish();
  }
  if (!owner) {
    base = readGuest();
    return;
  }
  await exclusive(async () => {
    const guest = readGuest();
    if (!guest.saved.length && !guest.lines.length) return;
    data = await send({
      kind: "import",
      batch: guest.batch,
      items: { saved: guest.saved, lines: guest.lines },
    });
    if (readGuest().batch === guest.batch) {
      memory = undefined;
      try {
        localStorage.removeItem(key);
      } catch {
        memory = { ...empty, batch: batchId() };
      }
    }
    channel?.postMessage("update");
  });
  base = { lines: data.lines, saved: data.saved };
}
async function drain() {
  if (working) return;
  working = true;
  try {
    while (queue.length || refresh) {
      if (owner === undefined || (!queue.length && refresh)) {
        refresh = false;
        try {
          await sync();
        } catch {
          if (owner === null) base = readGuest();
          else {
            owner = undefined;
            base = empty;
          }
          queue.length = 0;
          notice("Couldn’t sync shopping. Check your connection and refresh.");
        }
        publish();
        continue;
      }
      const item = queue[0];
      if (item.owner !== undefined && item.owner !== owner) {
        queue.shift();
        publish();
        continue;
      }
      try {
        if (owner) {
          const result = await send(item.edit);
          base = { lines: result.lines, saved: result.saved };
          channel?.postMessage("update");
        } else {
          await exclusive(async () => {
            base = apply(readGuest(), item.edit);
            writeGuest({ ...base, batch: batchId() });
          });
        }
        queue.shift();
        publish();
        notice(item.message);
      } catch {
        queue.length = 0;
        owner = undefined;
        base = empty;
        refresh = true;
        publish();
        notice("Couldn’t confirm the change. Check your cart and wishlist.");
      }
    }
  } finally {
    working = false;
  }
}
function reload() {
  refresh = true;
  void drain();
}
function storage(event: StorageEvent) {
  if (event.key === key || event.key === null) reload();
}
function visible() {
  if (!document.hidden) reload();
}
function invalidate() {
  if (!working) {
    owner = undefined;
    base = empty;
    publish();
  }
  reload();
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  if (listeners.size === 1) {
    window.addEventListener("storage", storage);
    window.addEventListener("focus", visible);
    window.addEventListener("pageshow", invalidate);
    document.addEventListener("visibilitychange", visible);
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(key);
      channel.onmessage = () => reload();
    }
    timer = window.setInterval(() => {
      if (owner !== null && !document.hidden) reload();
    }, 20000);
    reload();
  }
  return () => {
    listeners.delete(fn);
    if (!listeners.size) {
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", visible);
      window.removeEventListener("pageshow", invalidate);
      document.removeEventListener("visibilitychange", visible);
      window.clearInterval(timer);
      channel?.close();
      channel = undefined;
    }
  };
}
function commit(edit: Edit, message = "") {
  if (!validEdit(edit)) return;
  try {
    apply(current, edit);
  } catch {
    notice("Quantity too large.");
    return;
  }
  queue.push({ edit, message, owner });
  publish();
  void drain();
}
function add(id: string, finish = "Black", quantity = 1) {
  const product = products.find((p) => p.id === id);
  if (product)
    commit(
      { kind: "add", line: { id, finish, quantity } },
      quantity + " × " + product.title + " added to cart",
    );
}
function change(line: Line, finish: string, quantity: number) {
  commit({ kind: "change", line, finish, delta: quantity - line.quantity });
}
function remove(line: Line, save = false) {
  commit({ kind: "remove", line, save });
}
function toggleSaved(id: string) {
  commit({ kind: "save", id, saved: !current.saved.includes(id) });
}
export function useShopping() {
  const data = useSyncExternalStore(
    subscribe,
    () => current,
    () => empty,
  );
  return {
    lines: data.lines,
    saved: data.saved,
    add,
    remove,
    change,
    toggleSaved,
  };
}
export type Shopping = ReturnType<typeof useShopping>;
