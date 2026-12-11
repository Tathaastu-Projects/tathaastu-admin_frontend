"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import RichTextEditor from "@/components/RichTextEditor";
import { asErrorMessage, parseApiJson } from "@/lib/parseApiJson";

export type APlusModuleType = "banner" | "imageText" | "features" | "benefitGrid";

export type APlusModuleItem = {
  imageUrl?: string;
  title?: string;
  body?: string;
};

export type APlusModule = {
  id: string;
  type: APlusModuleType;
  title?: string;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  imagePosition?: "left" | "right";
  items?: APlusModuleItem[];
};

const MODULE_OPTIONS: { type: APlusModuleType; label: string; hint: string }[] = [
  { type: "banner", label: "Full-width banner", hint: "Hero image + optional title" },
  { type: "imageText", label: "Image + text", hint: "Photo left or right with story copy" },
  { type: "features", label: "3-column features", hint: "Up to 3 image + title + line" },
  { type: "benefitGrid", label: "Benefit grid", hint: "2–4 benefit tiles with images" },
];

function newId() {
  return `aplus-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyModule(type: APlusModuleType): APlusModule {
  if (type === "features") {
    return {
      id: newId(),
      type,
      title: "",
      items: [
        { imageUrl: "", title: "", body: "" },
        { imageUrl: "", title: "", body: "" },
        { imageUrl: "", title: "", body: "" },
      ],
    };
  }
  if (type === "benefitGrid") {
    return {
      id: newId(),
      type,
      title: "",
      items: [
        { imageUrl: "", title: "", body: "" },
        { imageUrl: "", title: "", body: "" },
      ],
    };
  }
  return {
    id: newId(),
    type,
    title: "",
    subtitle: "",
    body: "",
    imageUrl: "",
    imageAlt: "",
    imagePosition: "left",
  };
}

type Props = {
  value: APlusModule[];
  onChange: (modules: APlusModule[]) => void;
  actorHeaders: HeadersInit;
};

export default function APlusModulesEditor({ value, onChange, actorHeaders }: Props) {
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const modules = Array.isArray(value) ? value : [];

  const updateAt = (index: number, patch: Partial<APlusModule>) => {
    onChange(modules.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const updateItem = (modIndex: number, itemIndex: number, patch: Partial<APlusModuleItem>) => {
    const mod = modules[modIndex];
    if (!mod) return;
    const items = [...(mod.items || [])];
    items[itemIndex] = { ...items[itemIndex], ...patch };
    updateAt(modIndex, { items });
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= modules.length) return;
    const copy = modules.map((m) => ({ ...m }));
    const [row] = copy.splice(index, 1);
    copy.splice(next, 0, row);
    onChange(copy);
  };

  const remove = (index: number) => {
    onChange(modules.filter((_, i) => i !== index));
  };

  /** FormData uploads must NOT send Content-Type: application/json (browser sets multipart boundary). */
  const multipartHeaders = (): HeadersInit => {
    const raw =
      actorHeaders instanceof Headers
        ? Object.fromEntries(actorHeaders.entries())
        : Array.isArray(actorHeaders)
          ? Object.fromEntries(actorHeaders)
          : { ...(actorHeaders as Record<string, string>) };
    const next: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (!value) continue;
      if (key.toLowerCase() === "content-type") continue;
      next[key] = String(value);
    }
    return next;
  };

  const uploadImage = async (key: string, file: File | null, applyUrl: (url: string) => void) => {
    if (!file) return;
    setUploadingKey(key);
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
        throw new Error(asErrorMessage(data.message, "Image upload failed"));
      }
      const url = data.data?.[0]?.url;
      if (!url) throw new Error("Upload returned no URL");
      applyUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="rounded-2xl border border-brand-maroon/25 bg-[#faf6f2] p-4 ring-1 ring-brand-maroon/10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-stone-800">A+ Content (this product only)</p>
          <p className="mt-0.5 max-w-2xl text-xs text-stone-500">
            Visual story modules shown on the store product page. Each product has its own A+ —
            upload images and copy here, then Save Product. Empty = section hidden on store.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {MODULE_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              type="button"
              title={opt.hint}
              onClick={() => onChange([...modules, emptyModule(opt.type)])}
              disabled={modules.length >= 12}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:border-brand-maroon/40 disabled:opacity-50"
            >
              <Plus className="h-3 w-3" />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="mt-2 text-xs font-medium text-rose-600">{error}</p> : null}

      {!modules.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-stone-300 bg-white/70 px-4 py-6 text-center text-xs text-stone-500">
          No A+ modules yet. Add a banner or features block to build this product&apos;s story.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {modules.map((mod, index) => (
            <div
              key={mod.id}
              className="rounded-xl border border-stone-200 bg-white p-3 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-maroon">
                    {MODULE_OPTIONS.find((o) => o.type === mod.type)?.label || mod.type}
                  </p>
                  <p className="text-[11px] text-stone-400">Module {index + 1}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 disabled:opacity-40"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === modules.length - 1}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 disabled:opacity-40"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600"
                    aria-label="Remove module"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-3">
                {(mod.type === "banner" ||
                  mod.type === "imageText" ||
                  mod.type === "features" ||
                  mod.type === "benefitGrid") && (
                  <label className="block text-sm">
                    <span className="mb-1 block font-medium text-stone-700">
                      {mod.type === "banner" ? "Headline (optional)" : "Section title (optional)"}
                    </span>
                    <input
                      value={mod.title || ""}
                      onChange={(e) => updateAt(index, { title: e.target.value })}
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                      placeholder={
                        mod.type === "banner"
                          ? "Crafted for your intention"
                          : "Why this piece"
                      }
                    />
                  </label>
                )}

                {mod.type === "banner" ? (
                  <>
                    <label className="block text-sm">
                      <span className="mb-1 block font-medium text-stone-700">
                        Subtitle (optional)
                      </span>
                      <input
                        value={mod.subtitle || ""}
                        onChange={(e) => updateAt(index, { subtitle: e.target.value })}
                        className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                        placeholder="Short supporting line"
                      />
                    </label>
                    <ImageField
                      label="Banner image"
                      url={mod.imageUrl}
                      uploading={uploadingKey === `${mod.id}-main`}
                      inputRef={(el) => {
                        fileRefs.current[`${mod.id}-main`] = el;
                      }}
                      onPick={() => fileRefs.current[`${mod.id}-main`]?.click()}
                      onFile={(file) =>
                        uploadImage(`${mod.id}-main`, file, (url) =>
                          updateAt(index, { imageUrl: url }),
                        )
                      }
                      onClear={() => updateAt(index, { imageUrl: "" })}
                      hint="Recommended ~1464×600 (desktop). Mobile crops center."
                    />
                  </>
                ) : null}

                {mod.type === "imageText" ? (
                  <>
                    <div className="text-sm">
                      <span className="mb-1 block font-medium text-stone-700">
                        Image position
                      </span>
                      <p className="mb-2 text-[11px] text-stone-400">
                        Pick one side — where the photo sits next to the text on the product page.
                      </p>
                      <ImagePositionToggle
                        value={mod.imagePosition === "right" ? "right" : "left"}
                        onChange={(imagePosition) => {
                          onChange(
                            modules.map((row, i) =>
                              i === index ? { ...row, imagePosition } : row,
                            ),
                          );
                        }}
                      />
                      <p className="mt-1.5 text-[11px] font-medium text-stone-600">
                        Selected:{" "}
                        <span className="text-brand-maroon">
                          Image {mod.imagePosition === "right" ? "right" : "left"}
                        </span>
                      </p>
                    </div>
                    <ImageField
                      label="Module image"
                      url={mod.imageUrl}
                      uploading={uploadingKey === `${mod.id}-main`}
                      inputRef={(el) => {
                        fileRefs.current[`${mod.id}-main`] = el;
                      }}
                      onPick={() => fileRefs.current[`${mod.id}-main`]?.click()}
                      onFile={(file) =>
                        uploadImage(`${mod.id}-main`, file, (url) =>
                          updateAt(index, { imageUrl: url }),
                        )
                      }
                      onClear={() => updateAt(index, { imageUrl: "" })}
                      hint="Square or 4:5 lifestyle photo works best."
                    />
                    <div className="text-sm">
                      <span className="mb-1 block font-medium text-stone-700">Body copy</span>
                      <RichTextEditor
                        value={mod.body || ""}
                        onChange={(html) => updateAt(index, { body: html })}
                        placeholder="Short story — bold, bullets…"
                        minHeight="6rem"
                      />
                    </div>
                  </>
                ) : null}

                {(mod.type === "features" || mod.type === "benefitGrid") && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {(mod.items || []).map((item, itemIndex) => (
                      <div
                        key={`${mod.id}-item-${itemIndex}`}
                        className="rounded-xl border border-stone-100 bg-stone-50/80 p-3"
                      >
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                          Item {itemIndex + 1}
                        </p>
                        <ImageField
                          label="Image"
                          url={item.imageUrl}
                          compact
                          uploading={uploadingKey === `${mod.id}-item-${itemIndex}`}
                          inputRef={(el) => {
                            fileRefs.current[`${mod.id}-item-${itemIndex}`] = el;
                          }}
                          onPick={() =>
                            fileRefs.current[`${mod.id}-item-${itemIndex}`]?.click()
                          }
                          onFile={(file) =>
                            uploadImage(`${mod.id}-item-${itemIndex}`, file, (url) =>
                              updateItem(index, itemIndex, { imageUrl: url }),
                            )
                          }
                          onClear={() => updateItem(index, itemIndex, { imageUrl: "" })}
                        />
                        <input
                          value={item.title || ""}
                          onChange={(e) =>
                            updateItem(index, itemIndex, { title: e.target.value })
                          }
                          className="mt-2 w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm"
                          placeholder="Title"
                        />
                        <textarea
                          value={item.body || ""}
                          onChange={(e) =>
                            updateItem(index, itemIndex, { body: e.target.value })
                          }
                          rows={2}
                          className="mt-2 w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm"
                          placeholder="One short line"
                        />
                        {mod.type === "benefitGrid" && (mod.items || []).length > 2 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const items = (mod.items || []).filter((_, i) => i !== itemIndex);
                              updateAt(index, { items });
                            }}
                            className="mt-2 text-[11px] font-medium text-rose-600"
                          >
                            Remove item
                          </button>
                        ) : null}
                      </div>
                    ))}
                    {mod.type === "benefitGrid" && (mod.items || []).length < 4 ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateAt(index, {
                            items: [...(mod.items || []), { imageUrl: "", title: "", body: "" }],
                          })
                        }
                        className="flex min-h-[8rem] items-center justify-center rounded-xl border border-dashed border-stone-300 text-xs font-medium text-stone-500 hover:border-brand-maroon/40 hover:text-brand-maroon"
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        Add benefit
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ImagePositionToggle({
  value,
  onChange,
}: {
  value: "left" | "right";
  onChange: (value: "left" | "right") => void;
}) {
  return (
    <div
      className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1"
      role="radiogroup"
      aria-label="Image position"
    >
      {(["left", "right"] as const).map((pos) => {
        const active = value === pos;
        return (
          <button
            key={pos}
            type="button"
            role="radio"
            aria-checked={active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onChange(pos);
            }}
            className={cn(
              "min-w-[7.5rem] rounded-lg px-3 py-2 text-xs font-semibold transition",
              active
                ? "bg-brand-maroon text-white shadow-sm"
                : "bg-transparent text-stone-600 hover:bg-white hover:text-stone-900",
            )}
          >
            Image {pos}
          </button>
        );
      })}
    </div>
  );
}

function ImageField({
  label,
  url,
  uploading,
  onPick,
  onFile,
  onClear,
  inputRef,
  hint,
  compact,
}: {
  label: string;
  url?: string;
  uploading?: boolean;
  onPick: () => void;
  onFile: (file: File | null) => void;
  onClear: () => void;
  inputRef: (el: HTMLInputElement | null) => void;
  hint?: string;
  compact?: boolean;
}) {
  return (
    <div className="text-sm">
      <span className="mb-1 block font-medium text-stone-700">{label}</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0] || null;
          e.target.value = "";
          onFile(file);
        }}
      />
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-stone-200 bg-stone-50",
          compact ? "h-28" : "h-36 sm:h-44",
        )}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-stone-400">
            <ImagePlus className="h-5 w-5" />
            <span className="text-[11px]">No image</span>
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPick}
          disabled={uploading}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 disabled:opacity-50"
        >
          {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImagePlus className="h-3 w-3" />}
          {url ? "Replace" : "Upload"}
        </button>
        {url ? (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-[11px] font-medium text-rose-600"
          >
            Remove image
          </button>
        ) : null}
      </div>
      {hint ? <p className="mt-1 text-[11px] text-stone-400">{hint}</p> : null}
    </div>
  );
}
