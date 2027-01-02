import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Product } from "./data";
import { notifyAppEngagement } from "./app-engagement";

export type CartItem = {
  productId: string;
  name: string;
  brand: string;
  image: string;
  unitPrice: number;
  size: string;
  qty: number;
  availability: Product["availability"];
  leadTimeDays: number;
  depositPercent: number;
};

type CartCtx = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, size: string) => void;
  updateQty: (productId: string, size: string, qty: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "urbania.cart.v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch (error) {
      console.warn("Cart storage unavailable", error);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (error) {
      console.warn("Cart storage unavailable", error);
    }
  }, [items]);

  const addItem = (item: CartItem) => {
    notifyAppEngagement();
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.productId === item.productId && p.size === item.size);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + item.qty };
        return copy;
      }
      return [...prev, item];
    });
  };
  const removeItem = (productId: string, size: string) =>
    setItems((p) => p.filter((i) => !(i.productId === productId && i.size === size)));
  const updateQty = (productId: string, size: string, qty: number) =>
    setItems((p) =>
      p.map((i) =>
        i.productId === productId && i.size === size ? { ...i, qty: Math.max(1, qty) } : i,
      ),
    );
  const clear = () => setItems([]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);

  return (
    <Ctx.Provider value={{ items, addItem, removeItem, updateQty, clear, count, subtotal }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used within CartProvider");
  return c;
}
