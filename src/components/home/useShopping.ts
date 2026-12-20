import { useState } from "react";

function toggle(list: string[], id: string) {
  return list.includes(id)
    ? list.filter((value) => value !== id)
    : [...list, id];
}

export function useShopping() {
  const [cart, setCart] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  return {
    cart,
    saved,
    toggleCart: (id: string) => setCart((old) => toggle(old, id)),
    toggleSaved: (id: string) => setSaved((old) => toggle(old, id)),
  };
}
export type Shopping = ReturnType<typeof useShopping>;
