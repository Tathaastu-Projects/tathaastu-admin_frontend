"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { RefreshCw, ScrollText } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { asErrorMessage, parseApiJson } from "@/lib/parseApiJson";

type ActivityChange = {
  field: string;
  from: string;
  to: string;
};

type ActivityRow = {
  _id: string;
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  action?: string;
  area?: string;
  slug?: string;
  targetTitle?: string;
  detail?: string;
  changes?: ActivityChange[];
  statusCode?: number;
  createdAt?: string;
};

function authHeaders(token: string | null) {
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function whenLabel(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ActivityLogPage() {
  const token = useAuthStore((state) => state.token);
  const role = useAuthStore((state) => state.user?.role);
  const canView = role !== "user";
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    if (!token || !canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/activity?limit=400", { headers: authHeaders(token) });
      const data = await parseApiJson<{ success?: boolean; data?: ActivityRow[]; message?: string }>(res);
      if (!res.ok || !data.success) {
        throw new Error(asErrorMessage(data.message, "Could not load the activity log."));
      }
      setRows(Array.isArray(data.data) ? data.data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not load the activity log.");
    } finally {
      setLoading(false);
    }
  }, [token, canView]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      [
        row.actorName,
        row.actorEmail,
        row.actorRole,
        row.action,
        row.area,
        row.slug,
        row.targetTitle,
        row.detail,
        ...(row.changes || []).flatMap((change) => [change.field, change.from, change.to]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [rows, query]);

  return (
    <DashboardLayout>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <ScrollText className="h-6 w-6 text-spiritual-darkPurple" />
            Activity Log
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Each product row uses the slug as its key. Changed fields show the old value and the updated value, including price and text.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {!canView ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Only an admin or super admin can open this log.
        </p>
      ) : (
        <>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search slug, account, old value, or new value"
            className="mb-4 w-full max-w-md rounded-lg border border-gray-200 px-3 py-2 text-sm"
          />
          {error ? (
            <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          ) : null}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 font-semibold">Slug</th>
                  <th className="px-4 py-3 font-semibold">Old value → updated</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                      Loading log…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                      No activity yet. New edits, deletes, and price changes will appear here.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr key={row._id} className="border-t border-gray-100 align-top">
                      <td className="whitespace-nowrap px-4 py-3 text-gray-500">{whenLabel(row.createdAt)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{row.actorName || "Unknown"}</p>
                        <p className="text-xs text-gray-500">{row.actorEmail || "No email"}</p>
                        {row.actorRole ? (
                          <p className="mt-1 text-[11px] uppercase tracking-wide text-spiritual-darkPurple">{row.actorRole}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-gray-900">{row.slug || "—"}</p>
                        {row.targetTitle ? <p className="mt-1 text-xs text-gray-500">{row.targetTitle}</p> : null}
                      </td>
                      <td className="px-4 py-3 text-gray-800">
                        <span
                          className={`mb-2 inline-block rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            row.action === "delete" || row.action === "failed"
                              ? "bg-red-50 text-red-700"
                              : row.changes?.length
                                ? "bg-amber-50 text-amber-800"
                                : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {row.action || row.area || "update"}
                        </span>
                        {row.changes && row.changes.length > 0 ? (
                          <div className="mt-2 space-y-2">
                            {row.changes.map((change) => (
                              <div key={`${row._id}-${change.field}`} className="grid gap-2 sm:grid-cols-[9rem_1fr_1fr]">
                                <p className="text-xs font-semibold text-gray-600">{change.field}</p>
                                <p className="whitespace-pre-wrap rounded bg-red-50 px-2 py-1 text-xs text-red-900">
                                  <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-red-400">
                                    Old
                                  </span>
                                  {change.from || "—"}
                                </p>
                                <p className="whitespace-pre-wrap rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-950">
                                  <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                                    Updated
                                  </span>
                                  {change.to || "—"}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-gray-700">{row.detail}</p>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
