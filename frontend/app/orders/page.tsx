"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Order } from "@/lib/types";
import { btnDanger, card, money, STATUS_STYLE } from "@/lib/ui";
import RequireAuth from "@/components/RequireAuth";

function OrdersView() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Order[]>("/orders").then(setOrders).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function cancel(id: number) {
    if (!confirm(`Cancel order #${id}?`)) return;
    try { await api(`/orders/${id}/cancel`, { method: "POST" }); load(); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">My orders</h1>
      {error && <p className="text-red-600">{error}</p>}
      {orders?.length === 0 && <p className="text-gray-500">No orders yet.</p>}
      {orders?.map((o) => (
        <div key={o.id} className={card}>
          <div className="flex items-center justify-between">
            <span className="font-semibold">Order #{o.id}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[o.status] ?? ""}`}>{o.status}</span>
          </div>
          <p className="text-xs text-gray-500">{o.created_at ? new Date(o.created_at).toLocaleString() : ""}</p>
          <ul className="mt-2 text-sm text-gray-700">
            {o.items.map((i) => <li key={i.product_id}>{i.quantity} × {i.product_name} ({money(i.unit_price)})</li>)}
          </ul>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-bold">{money(o.total)}</span>
            {(o.status === "pending" || o.status === "confirmed") && (
              <button className={btnDanger} onClick={() => cancel(o.id)}>Cancel order</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  return <RequireAuth><OrdersView /></RequireAuth>;
}
