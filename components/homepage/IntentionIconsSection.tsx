"use client";

import { useEffect, useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
import { parseApiJson } from "@/lib/parseApiJson";

type IntentionIcon = {
  id: string;
  name: string;
  description?: string;
  color?: string;
  image?: string;
};

const STORE_ORIGIN = "http://localhost:3025";

function previewSrc(url?: string) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) return url;
  if (url.startsWith("/uploads/")) return url;
  return `${STORE_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
}

export function IntentionIconsSection() {
  const [items, setItems] = useState<IntentionIcon[]>([]);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/store/admin/intention-icons");
      const payload = await parseApiJson<{
        success?: boolean;
        message?: string;
        data?: IntentionIcon[];
      }>(response);
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Failed to load intention icons");
      }
      const data = payload.data || [];
      setItems(data);
      setPreviews(Object.fromEntries(data.map((item) => [item.id, previewSrc(item.image || "")])));
      setFiles({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load intention icons");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (item: IntentionIcon) => {
    const file = files[item.id];
    if (!file) {
      setError(`Choose an icon image for ${item.name} first`);
      return;
    }
    setSavingId(item.id);
    setError("");
    setSaved("");
    try {
      const body = new FormData();
      body.set("icon", file);
      const response = await fetch(`/api/store/admin/intention-icons/${item.id}`, {
        method: "PUT",
        body,
      });
      const payload = await parseApiJson<{
        success?: boolean;
        message?: string;
      }>(response);
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Failed to update icon");
      }
      setSaved(`${item.name} icon updated`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update icon");
    } finally {
      setSavingId("");
    }
  };

  const clearIcon = async (item: IntentionIcon) => {
    const ok = window.confirm(
      `Clear custom icon for ${item.name}? The storefront will show the first letter instead.`,
    );
    if (!ok) return;
    setSavingId(item.id);
    setError("");
    setSaved("");
    try {
      const response = await fetch(`/api/store/admin/intention-icons/${item.id}/icon`, {
        method: "DELETE",
      });
      const payload = await parseApiJson<{
        success?: boolean;
        message?: string;
      }>(response);
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Failed to clear icon");
      }
      setFiles((prev) => ({ ...prev, [item.id]: null }));
      setSaved(`${item.name} icon cleared`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear icon");
    } finally {
      setSavingId("");
    }
  };

  if (loading) {
    return <p className="p-6 text-sm text-stone-500">Loading intention icons…</p>;
  }

  return (
    <div className="space-y-5 p-5 md:p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-maroon/10 text-brand-maroon">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-serif text-xl font-semibold text-stone-900">Shop by Intention icons</h3>
          <p className="mt-1 text-sm text-stone-500">
            Upload the circular icon for each intention card on the Siddhmantrit homepage. If no
            icon is set, the storefront shows the first letter — never a product photo.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </div>
      ) : null}
      {saved ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {saved}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full"
                style={{ backgroundColor: `${item.color || "#2F4F3E"}22` }}
              >
                {previews[item.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previews[item.id]}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      (event.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <span
                    className="font-serif text-lg font-semibold"
                    style={{ color: item.color || "#2F4F3E" }}
                  >
                    {item.name.slice(0, 1)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-stone-900">{item.name}</p>
                <p className="text-xs text-stone-500">{item.description || item.id}</p>
              </div>
            </div>

            <label className="mt-3 block text-sm text-stone-700">
              Icon image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="mt-1 block w-full text-sm"
                onChange={(event) => {
                  const next = event.target.files?.[0] || null;
                  setFiles((prev) => ({ ...prev, [item.id]: next }));
                  if (next) {
                    setPreviews((prev) => ({ ...prev, [item.id]: URL.createObjectURL(next) }));
                  }
                }}
              />
            </label>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => save(item)}
                disabled={savingId === item.id || !files[item.id]}
                className="rounded-xl bg-brand-maroon px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {savingId === item.id ? "Saving…" : "Save icon"}
              </button>
              <button
                type="button"
                onClick={() => clearIcon(item)}
                disabled={savingId === item.id || !item.image}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
