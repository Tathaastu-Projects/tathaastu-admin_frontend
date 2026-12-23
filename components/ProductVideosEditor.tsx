"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2, Video } from "lucide-react";
import { asErrorMessage, parseApiJson } from "@/lib/parseApiJson";

export type ProductVideo = {
  id: string;
  url: string;
  posterUrl?: string;
  title?: string;
  isActive?: boolean;
};

const MAX_VIDEOS = 10;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

function newId() {
  return `video-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type Props = {
  value: ProductVideo[];
  onChange: (videos: ProductVideo[]) => void;
  actorHeaders: HeadersInit;
};

export default function ProductVideosEditor({ value, onChange, actorHeaders }: Props) {
  const [uploading, setUploading] = useState(false);
  const [posterUploadingId, setPosterUploadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const videos = Array.isArray(value) ? value : [];

  /** FormData uploads must NOT send Content-Type: application/json (browser sets multipart boundary). */
  const multipartHeaders = (): HeadersInit => {
    const raw =
      actorHeaders instanceof Headers
        ? Object.fromEntries(actorHeaders.entries())
        : Array.isArray(actorHeaders)
          ? Object.fromEntries(actorHeaders)
          : { ...(actorHeaders as Record<string, string>) };
    const next: Record<string, string> = {};
    for (const [key, val] of Object.entries(raw)) {
      if (!val) continue;
      if (key.toLowerCase() === "content-type") continue;
      next[key] = String(val);
    }
    return next;
  };

  const updateAt = (index: number, patch: Partial<ProductVideo>) => {
    onChange(videos.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= videos.length) return;
    const copy = [...videos];
    const [row] = copy.splice(index, 1);
    copy.splice(next, 0, row);
    onChange(copy);
  };

  const remove = (index: number) => {
    onChange(videos.filter((_, i) => i !== index));
  };

  const uploadVideos = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_VIDEOS - videos.length;
    if (room <= 0) {
      setError(`Maximum ${MAX_VIDEOS} videos per product`);
      return;
    }
    const picked = Array.from(files).slice(0, Math.min(room, 6));
    const tooBig = picked.find((f) => f.size > MAX_VIDEO_BYTES);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than 25 MB. Please upload a video up to 25 MB.`);
      return;
    }
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      picked.forEach((file) => body.append("videos", file));
      const response = await fetch("/api/products/upload-videos", {
        method: "POST",
        headers: multipartHeaders(),
        body,
      });
      const data = await parseApiJson<{
        success?: boolean;
        message?: string;
        data?: { url?: string }[];
      }>(response);
      if (!response.ok || !data.success) {
        throw new Error(asErrorMessage(data.message, "Video upload failed"));
      }
      const added = (data.data || [])
        .map((row) => String(row?.url || "").trim())
        .filter(Boolean)
        .map((url) => ({ id: newId(), url, posterUrl: "", title: "", isActive: true }));
      onChange([...videos, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video upload failed");
    } finally {
      setUploading(false);
    }
  };

  const uploadPoster = async (index: number, file: File | null) => {
    const row = videos[index];
    if (!file || !row) return;
    setPosterUploadingId(row.id);
    setError("");
    try {
      const body = new FormData();
      body.append("images", file);
      const response = await fetch("/api/products/upload-images", {
        method: "POST",
        headers: multipartHeaders(),
        body,
      });
      const data = await parseApiJson<{
        success?: boolean;
        message?: string;
        data?: { url?: string }[];
      }>(response);
      if (!response.ok || !data.success) {
        throw new Error(asErrorMessage(data.message, "Cover image upload failed"));
      }
      const url = data.data?.[0]?.url;
      if (!url) throw new Error("Upload returned no URL");
      updateAt(index, { posterUrl: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cover image upload failed");
    } finally {
      setPosterUploadingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-stone-800">Product videos (Watch and Shop)</p>
          <p className="mt-0.5 max-w-2xl text-xs text-stone-500">
            Vertical (9:16) videos shown in the &quot;Watch and Shop&quot; section on this product&apos;s
            page. Upload MP4 / WebM / MOV (up to 25 MB, auto-compressed), then Save Product. No
            videos = section hidden.
          </p>
        </div>
        <label
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:border-brand-maroon/40 ${
            uploading || videos.length >= MAX_VIDEOS ? "pointer-events-none opacity-50" : ""
          }`}
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />}
          {uploading ? "Uploading…" : "Upload videos"}
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            multiple
            className="hidden"
            onChange={(e) => {
              void uploadVideos(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {error ? <p className="mt-2 text-xs font-medium text-rose-600">{error}</p> : null}

      {!videos.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-stone-300 bg-white/70 px-4 py-6 text-center text-xs text-stone-500">
          No videos yet for this product.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {videos.map((video, index) => (
            <div key={video.id} className="flex gap-3 rounded-xl border border-stone-200 bg-white p-3">
              <div className="relative aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-lg bg-stone-900">
                <video
                  src={video.url}
                  poster={video.posterUrl || undefined}
                  muted
                  playsInline
                  preload="metadata"
                  controls
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  value={video.title || ""}
                  onChange={(e) => updateAt(index, { title: e.target.value })}
                  className="w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                  placeholder="Caption (optional)"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-brand-maroon">
                  {posterUploadingId === video.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3 w-3" />
                  )}
                  {video.posterUrl ? "Change cover image" : "Add cover image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void uploadPoster(index, e.target.files?.[0] || null);
                      e.target.value = "";
                    }}
                  />
                </label>
                {video.posterUrl ? (
                  <button
                    type="button"
                    onClick={() => updateAt(index, { posterUrl: "" })}
                    className="self-start text-[11px] text-stone-500 hover:text-rose-600"
                  >
                    Remove cover
                  </button>
                ) : null}
                <label className="inline-flex items-center gap-1.5 text-[11px] text-stone-600">
                  <input
                    type="checkbox"
                    checked={video.isActive !== false}
                    onChange={(e) => updateAt(index, { isActive: e.target.checked })}
                  />
                  Show on store
                </label>
                <div className="mt-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="rounded-md border border-stone-200 p-1 text-stone-600 disabled:opacity-40"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === videos.length - 1}
                    className="rounded-md border border-stone-200 p-1 text-stone-600 disabled:opacity-40"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="ml-auto rounded-md border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                    aria-label="Remove video"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
