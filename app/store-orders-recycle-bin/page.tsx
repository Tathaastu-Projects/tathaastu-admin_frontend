"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  Search,
  RefreshCw,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

function adminHeaders(token: string | null, json = false): HeadersInit {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface RecycledOrder {
  _id: string;
  orderNumber: string;
  customer?: { name?: string; phone?: string; email?: string };
  pricing?: { total?: number };
  paymentMethod?: string;
  paymentStatus?: string;
  status?: string;
  deletedAt?: string;
  deletedBy?: { name?: string; email?: string };
  createdAt?: string;
}

function money(value?: number) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StoreOrdersRecycleBinPage() {
  const token = useAuthStore((state) => state.token);
  const isSuper = useAuthStore((state) => state.user?.role === "superadmin");

  const [orders, setOrders] = useState<RecycledOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const loadBin = useCallback(async () => {
    if (!isSuper) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (query.trim()) params.set("q", query.trim());

      const response = await fetch(`/api/store/admin/orders-recycle-bin?${params.toString()}`, {
        cache: "no-store",
        headers: adminHeaders(token),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Failed to load recycle bin");
      }
      setOrders(json.data || []);
      setPages(json.pagination?.pages || 1);
      setTotal(json.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load recycle bin");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, query, token, isSuper]);

  useEffect(() => {
    loadBin();
  }, [loadBin]);

  const restoreOrder = async (order: RecycledOrder) => {
    const ok = window.confirm(`Restore order ${order.orderNumber} back to Store Orders?`);
    if (!ok) return;
    setBusyId(order._id);
    try {
      const response = await fetch(`/api/store/admin/orders-recycle-bin/${order._id}/restore`, {
        method: "POST",
        headers: adminHeaders(token),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Restore failed");
      }
      showToast(json.message || "Order restored");
      await loadBin();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setBusyId(null);
    }
  };

  const permanentDeleteOne = async (order: RecycledOrder) => {
    const ok = window.confirm(
      `Permanently delete order ${order.orderNumber}?\n\nThis cannot be undone.`,
    );
    if (!ok) return;
    setBusyId(order._id);
    try {
      const response = await fetch(`/api/store/admin/orders-recycle-bin/${order._id}`, {
        method: "DELETE",
        headers: adminHeaders(token),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Delete failed");
      }
      showToast(json.message || "Permanently deleted");
      await loadBin();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const emptyBin = async () => {
    if (total <= 0) {
      showToast("Recycle bin is already empty");
      return;
    }
    const ok = window.confirm(
      `Empty recycle bin?\n\nThis permanently deletes ${total} order(s). This cannot be undone.`,
    );
    if (!ok) return;
    setEmptying(true);
    try {
      const response = await fetch(`/api/store/admin/orders-recycle-bin/empty`, {
        method: "DELETE",
        headers: adminHeaders(token),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Failed to empty recycle bin");
      }
      showToast(json.message || "Recycle bin emptied");
      setPage(1);
      await loadBin();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Empty failed");
    } finally {
      setEmptying(false);
    }
  };

  if (!isSuper) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Orders Recycle Bin</h1>
          <p className="max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Only a super admin can open this screen.
          </p>
          <Link
            href="/store-orders"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-spiritual-darkPurple underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Store Orders
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Orders Recycle Bin</h1>
            <p className="text-gray-600 max-w-2xl">
              Soft-deleted store orders land here. Restore them, delete one forever, or empty the
              whole bin. Super admin only.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/store-orders"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-spiritual-lightGold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Store Orders
            </Link>
            <button
              type="button"
              onClick={() => loadBin()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-spiritual-lightGold transition-colors"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => emptyBin()}
              disabled={emptying || total <= 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-300 bg-rose-600 text-white hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              {emptying ? "Emptying…" : "Empty Recycle Bin"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100">
            <p className="text-sm text-gray-500">In recycle bin</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{total}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-md border border-gray-100">
            <p className="text-sm text-gray-500">Page</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">
              {page} / {pages}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-md flex flex-wrap items-center gap-3">
          <form
            className="relative flex-1 min-w-[220px] flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuery(searchInput.trim());
            }}
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search order #, name, phone, email"
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-spiritual-purple text-white font-medium hover:bg-spiritual-darkPurple"
            >
              Search
            </button>
          </form>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wide">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Deleted</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-gray-500">
                      Loading recycle bin…
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-gray-500">
                      Recycle bin is empty
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order._id} className="border-t border-gray-100 hover:bg-rose-50/40">
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {order.orderNumber}
                        <div className="text-xs font-normal text-gray-500 mt-0.5 capitalize">
                          {order.status} · {order.paymentMethod} · {order.paymentStatus}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-800">{order.customer?.name || "—"}</div>
                        <div className="text-gray-500">{order.customer?.phone}</div>
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {money(order.pricing?.total)}
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        <div>{formatDate(order.deletedAt)}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          by {order.deletedBy?.name || order.deletedBy?.email || "—"}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busyId === order._id}
                            onClick={() => restoreOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore
                          </button>
                          <button
                            type="button"
                            disabled={busyId === order._id}
                            onClick={() => permanentDeleteOne(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete forever
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 bg-gray-50">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <span className="text-sm text-gray-600">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {toast ? (
        <div className="fixed bottom-6 right-6 z-[60] rounded-lg bg-gray-900 text-white px-4 py-2 shadow-lg text-sm">
          {toast}
        </div>
      ) : null}
    </DashboardLayout>
  );
}
