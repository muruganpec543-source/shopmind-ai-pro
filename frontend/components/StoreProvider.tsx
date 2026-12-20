"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Store } from "@/lib/types";

type StoreCtx = { stores: Store[]; store: Store | null; setStoreId: (id: number) => void };
const Ctx = createContext<StoreCtx>({ stores: [], store: null, setStoreId: () => {} });
export const useStore = () => useContext(Ctx);

export default function StoreProvider({ children }: { children: React.ReactNode }) {
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setId] = useState<number | null>(null);

  useEffect(() => {
    api<Store[]>("/stores").then((list) => {
      setStores(list);
      const saved = Number(localStorage.getItem("storeId"));
      setId(list.find((s) => s.id === saved)?.id ?? list[0]?.id ?? null);
    }).catch(() => {});
  }, []);

  const setStoreId = (id: number) => { setId(id); localStorage.setItem("storeId", String(id)); };
  const store = stores.find((s) => s.id === storeId) ?? null;
  return <Ctx.Provider value={{ stores, store, setStoreId }}>{children}</Ctx.Provider>;
}
