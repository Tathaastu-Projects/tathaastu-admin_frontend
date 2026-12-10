"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  RefreshCw,
  RotateCcw,
  Filter,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  Package,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

function adminHeaders(token: string | null, json = false): HeadersInit {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

type ReturnType = "return" | "replace";
type ReturnStatus = "pending" | "reviewing" | "approved" | "rejected" | "completed";
type ReturnReason = "damaged" | "defective" | "incorrect" | "missing" | "other";

interface StoreReturnRow {
  id: string;
  type: ReturnType;
  reason: ReturnReason;
  status: ReturnStatus;
  orderId: string;
  orderNumber: string;
  productId: string;
  productTitle: string;
  productImage?: string;
  productSlug?: string;
  variantLabel?: string;
  quantity: number;
  notes?: string;
  adminNote?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  createdAt?: string;
  updatedAt?: string;
}

const STATUSES: ReturnStatus[] = [
  "pending",
  "reviewing",
  "approved",
  "rejected",
  "completed",
];

const TYPES: ReturnType[] = ["return", "replace"];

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

function statusTone(status: ReturnStatus) {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "reviewing":
      return "bg-sky-100 text-sky-800";
    case "approved":
      return "bg-emerald-100 text-emerald-800";
    case "rejected":
      return "bg-rose-100 text-rose-800";
    case "completed":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function typeTone(type: ReturnType) {
  return type === "replace"
    ? "bg-violet-100 text-violet-800"
    : "bg-orange-100 text-orange-800";
}

export default function StoreReturnsPage() {
  const token = useAuthStore((state) => state.token);

  const [rows, setRows] = useState<StoreReturnRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<StoreReturnRow | null>(null);
  const [editStatus, setEditStatus] = useState<ReturnStatus>("pending");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (typeFilter !== "all") params.set("type", typeFilter);

      const response = await fetch(`/api/store/admin/returns?${params.toString()}`, {
        cache: "no-store",
        headers: adminHeaders(token),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Failed to load return requests");
      }
      setRows(json.data || []);
      setPages(json.pagination?.pages || 1);
      setTotal(json.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load return requests");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, typeFilter, token]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const openDetail = (row: StoreReturnRow) => {
    setSelected(row);
    setEditStatus(row.status);
    setAdminNote(row.adminNote || "");
  };

  const saveUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/store/admin/returns/${selected.id}`, {
        method: "PATCH",
        headers: adminHeaders(token, true),
        body: JSON.stringify({
          status: editStatus,
          adminNote,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.message || "Failed to update request");
      }
      setSelected(null);
      showToast("Request updated");
      await loadRows();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-spiritual-darkPurple">
              Returns &amp; Replacements
            </h1>
            <p className="text-gray-600 mt-1">
              Track customer return and replace requests from the Siddhmantrit website account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadRows()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 text-sm text-gray-500">
            <Filter className="w-4 h-4" />
            Filters
          </div>
          <select
            value={typeFilter}
            onChange={(e) => {
              setPage(1);
              setTypeFilter(e.target.value);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple outline-none"
          >
            <option value="all">All types</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {type === "replace" ? "Replace" : "Return"}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple outline-none"
          >
            <option value="all">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <p className="text-sm text-gray-500 ml-auto">{total} request{total === 1 ? "" : "s"}</p>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-4 py-3">
            {error}
          </div>
        ) : null}

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead className="bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Type</th>
                  <th className="px-5 py-3 text-left font-semibold">Order</th>
                  <th className="px-5 py-3 text-left font-semibold">Customer</th>
                  <th className="px-5 py-3 text-left font-semibold">Product</th>
                  <th className="px-5 py-3 text-left font-semibold">Reason</th>
                  <th className="px-5 py-3 text-left font-semibold">Status</th>
                  <th className="px-5 py-3 text-left font-semibold">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-gray-500">
                      Loading requests…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-gray-500">
                      <RotateCcw className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      No return or replace requests yet
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => openDetail(row)}
                      className="hover:bg-spiritual-lightGold/60 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            "px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide",
                            typeTone(row.type),
                          )}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-spiritual-darkPurple">
                        {row.orderNumber}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-800">
                          {row.customerName || "—"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {row.customerPhone || row.customerEmail || ""}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-800 line-clamp-1">
                          {row.productTitle || "Item"}
                        </div>
                        <div className="text-sm text-gray-500">
                          Qty {row.quantity}
                          {row.variantLabel ? ` · ${row.variantLabel}` : ""}
                        </div>
                      </td>
                      <td className="px-5 py-4 capitalize text-gray-700">{row.reason}</td>
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            "px-2.5 py-1 rounded-full text-xs font-medium",
                            statusTone(row.status),
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {formatDate(row.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {pages > 1 ? (
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">
                Page {page} of {pages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <aside
            className="h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-200 bg-white px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-spiritual-purple">
                  {selected.type === "replace" ? "Replacement" : "Return"} request
                </p>
                <h2 className="mt-1 text-xl font-bold text-spiritual-darkPurple">
                  {selected.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white border border-gray-200">
                  {selected.productImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.productImage}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{selected.productTitle || "Item"}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    Qty {selected.quantity}
                    {selected.variantLabel ? ` · ${selected.variantLabel}` : ""}
                  </p>
                  <p className="mt-1 text-xs capitalize text-gray-500">Reason: {selected.reason}</p>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Customer
                </p>
                <p className="font-medium text-gray-900">{selected.customerName || "—"}</p>
                {selected.customerPhone ? (
                  <p className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-3.5 h-3.5" />
                    {selected.customerPhone}
                  </p>
                ) : null}
                {selected.customerEmail ? (
                  <p className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail className="w-3.5 h-3.5" />
                    {selected.customerEmail}
                  </p>
                ) : null}
              </div>

              {selected.notes ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    Customer notes
                  </p>
                  <p className="mt-2 text-sm text-amber-950 whitespace-pre-wrap">{selected.notes}</p>
                </div>
              ) : null}

              <div className="space-y-3 rounded-xl border border-gray-200 p-4">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-gray-700">Status</span>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ReturnStatus)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple outline-none"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-gray-700">Admin note</span>
                  <textarea
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    rows={4}
                    placeholder="Internal note or update visible to customer on account Returns tab"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple outline-none resize-y"
                  />
                </label>
                <p className="text-xs text-gray-500">
                  Submitted {formatDate(selected.createdAt)}
                  {selected.updatedAt ? ` · Updated ${formatDate(selected.updatedAt)}` : ""}
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveUpdate()}
                  className="w-full rounded-lg bg-spiritual-purple px-4 py-2.5 font-medium text-white hover:bg-spiritual-darkPurple disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save update"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      {toast ? (
        <div className="fixed bottom-6 right-6 z-[60] rounded-lg bg-gray-900 px-4 py-2.5 text-sm text-white shadow-lg">
          {toast}
        </div>
      ) : null}
    </DashboardLayout>
  );
}
