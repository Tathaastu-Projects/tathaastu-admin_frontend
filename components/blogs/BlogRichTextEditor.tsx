"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  RemoveFormatting,
  Trash2,
  Underline,
  Video,
} from "lucide-react";
import { parseApiJson } from "@/lib/parseApiJson";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

type EmbeddedMedia = {
  kind: "video" | "image";
  index: number;
  src: string;
  label: string;
};

function run(command: string, commandValue?: string) {
  document.execCommand(command, false, commandValue);
}

function prepareEditorHtml(html: string) {
  if (!html) return "";
  return html
    .replace(/<video\b([^>]*)>/gi, (_match, attrs: string) => {
      const cleaned = attrs
        .replace(/\s+preload\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .trim();
      const extra = [
        'preload="none"',
        /\bcontrols\b/i.test(cleaned) ? "" : "controls",
        /\bplaysinline\b/i.test(cleaned) ? "" : "playsinline",
      ]
        .filter(Boolean)
        .join(" ");
      return `<video ${cleaned ? `${cleaned} ` : ""}${extra}>`;
    })
    .replace(/<img\b([^>]*)>/gi, (_match, attrs: string) => {
      const cleaned = attrs.trim();
      const extra = [
        /\bloading\s*=/i.test(cleaned) ? "" : 'loading="lazy"',
        /\bdecoding\s*=/i.test(cleaned) ? "" : 'decoding="async"',
      ]
        .filter(Boolean)
        .join(" ");
      return `<img ${cleaned}${extra ? ` ${extra}` : ""}>`;
    });
}

function optimizeEditorMedia(root: HTMLElement) {
  root.querySelectorAll("video").forEach((video) => {
    video.preload = "none";
    video.controls = true;
    video.playsInline = true;
  });
  root.querySelectorAll("img").forEach((img) => {
    img.loading = "lazy";
    img.decoding = "async";
  });
}

function fileLabel(src: string, fallback: string) {
  const clean = src.split("?")[0].split("#")[0];
  const last = clean.split("/").filter(Boolean).pop() || fallback;
  return last.replace(/^\d+-[a-f0-9]+-/, "");
}

function extractEmbeddedMedia(html: string): EmbeddedMedia[] {
  if (!html || typeof window === "undefined" || typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const list: EmbeddedMedia[] = [];
  doc.querySelectorAll("video").forEach((node, index) => {
    const src = node.getAttribute("src") || node.querySelector("source")?.getAttribute("src") || "";
    if (!src) return;
    list.push({ kind: "video", index, src, label: fileLabel(src, `Video ${index + 1}`) });
  });
  doc.querySelectorAll("img").forEach((node, index) => {
    const src = node.getAttribute("src") || "";
    if (!src) return;
    list.push({ kind: "image", index, src, label: fileLabel(src, `Image ${index + 1}`) });
  });
  return list;
}

function removeMediaFromElement(node: Element) {
  const parent = node.parentElement;
  node.remove();
  if (
    parent &&
    (parent.tagName === "P" || parent.tagName === "FIGURE" || parent.tagName === "DIV") &&
    !parent.textContent?.trim() &&
    !parent.querySelector("img, video, iframe")
  ) {
    parent.remove();
  }
}

export function BlogRichTextEditor({
  value,
  onChange,
  placeholder = "Write the article…",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const lastHtml = useRef<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<"image" | "video" | null>(null);

  const embeddedMedia = useMemo(() => extractEmbeddedMedia(value), [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value !== lastHtml.current) {
      const prepared = prepareEditorHtml(value || "");
      if (el.innerHTML !== prepared) {
        el.innerHTML = prepared;
        optimizeEditorMedia(el);
      }
      lastHtml.current = value || "";
    }
  }, [value]);

  function emit() {
    const el = ref.current;
    if (!el) return;
    optimizeEditorMedia(el);
    const html = el.innerHTML === "<br>" ? "" : el.innerHTML;
    lastHtml.current = html;
    onChange(html);
  }

  function apply(command: string, commandValue?: string) {
    ref.current?.focus();
    run(command, commandValue);
    emit();
  }

  function removeMedia(kind: "video" | "image", index: number) {
    const el = ref.current;
    if (el) {
      const target = el.querySelectorAll(kind === "video" ? "video" : "img")[index];
      if (target) {
        removeMediaFromElement(target);
        emit();
        return;
      }
    }
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(value || "", "text/html");
      const target = doc.body.querySelectorAll(kind === "video" ? "video" : "img")[index];
      if (target) {
        removeMediaFromElement(target);
        const nextHtml = doc.body.innerHTML === "<br>" ? "" : doc.body.innerHTML;
        lastHtml.current = nextHtml;
        onChange(nextHtml);
      }
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Backspace" && event.key !== "Delete") return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !ref.current) return;
    const range = sel.getRangeAt(0);
    if (!range.collapsed) return;

    const container = range.startContainer;
    const block =
      container.nodeType === Node.ELEMENT_NODE
        ? (container as Element)
        : container.parentElement;
    if (!block) return;

    const mediaChild = block.querySelector("video, img");
    if (mediaChild && !block.textContent?.trim()) {
      event.preventDefault();
      removeMediaFromElement(mediaChild);
      emit();
    }
  }

  async function uploadAndInsert(file: File, kind: "image" | "video") {
    setUploading(kind);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/store/admin/blogs/media", { method: "POST", body });
      const payload = await parseApiJson(response);
      if (!response.ok || !payload?.success || !payload?.data?.url) {
        throw new Error(payload?.message || "Upload failed");
      }
      const url = String(payload.data.url);
      ref.current?.focus();
      if (kind === "video") {
        run("insertHTML", `<p><video src="${url}" controls playsinline preload="none"></video></p>`);
      } else {
        run("insertHTML", `<p><img src="${url}" alt="" loading="lazy"></p>`);
      }
      emit();
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-stone-200 bg-stone-50 px-1.5 py-1">
        <ToolbarBtn label="Heading" onClick={() => apply("formatBlock", "h2")}>
          <Heading2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Subheading" onClick={() => apply("formatBlock", "h3")}>
          <Heading3 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Paragraph" onClick={() => apply("formatBlock", "p")}>
          <span className="px-0.5 text-[11px] font-semibold">P</span>
        </ToolbarBtn>
        <span className="mx-1 h-4 w-px bg-stone-200" />
        <ToolbarBtn label="Bold" onClick={() => apply("bold")}>
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Italic" onClick={() => apply("italic")}>
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Underline" onClick={() => apply("underline")}>
          <Underline className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <span className="mx-1 h-4 w-px bg-stone-200" />
        <ToolbarBtn label="Bullet list" onClick={() => apply("insertUnorderedList")}>
          <List className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Numbered list" onClick={() => apply("insertOrderedList")}>
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Link"
          onClick={() => {
            const href = window.prompt("Link URL");
            if (href) apply("createLink", href);
          }}
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <span className="mx-1 h-4 w-px bg-stone-200" />
        <ToolbarBtn label="Insert image" onClick={() => imageInput.current?.click()}>
          <ImagePlus className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Clear formatting" onClick={() => apply("removeFormat")}>
          <RemoveFormatting className="h-3.5 w-3.5" />
        </ToolbarBtn>
        {uploading ? (
          <span className="ml-2 text-xs font-medium text-brand-maroon">
            Uploading {uploading}…
          </span>
        ) : null}
      </div>

      {embeddedMedia.length ? (
        <div className="border-b border-stone-200 bg-stone-50/70 px-3 py-2">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            Article media ({embeddedMedia.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {embeddedMedia.map((item) => (
              <div
                key={`${item.kind}-${item.index}-${item.src}`}
                className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-700"
              >
                {item.kind === "video" ? (
                  <Video className="h-3.5 w-3.5 shrink-0 text-brand-maroon" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.src}
                    alt=""
                    loading="lazy"
                    className="h-5 w-5 shrink-0 rounded object-cover"
                  />
                )}
                <span className="max-w-[180px] truncate" title={item.src}>
                  {item.label}
                </span>
                <button
                  type="button"
                  onClick={() => removeMedia(item.kind, item.index)}
                  className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="relative">
        {!value || value === "<br>" ? (
          <span className="pointer-events-none absolute left-3 top-2.5 text-sm text-stone-400">
            {placeholder}
          </span>
        ) : null}
        <div
          ref={ref}
          contentEditable
          role="textbox"
          aria-multiline="true"
          suppressContentEditableWarning
          onInput={emit}
          onBlur={emit}
          onKeyDown={handleKeyDown}
          className="blog-admin-editor min-h-[22rem] px-3 py-2.5 text-sm text-stone-800 outline-none"
        />
      </div>

      <input
        ref={imageInput}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void uploadAndInsert(file, "image").catch((err) => {
            window.alert(err instanceof Error ? err.message : "Image upload failed");
          });
        }}
      />
      <input
        ref={videoInput}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void uploadAndInsert(file, "video").catch((err) => {
            window.alert(err instanceof Error ? err.message : "Video upload failed");
          });
        }}
      />

      <style jsx global>{`
        .blog-admin-editor h2 {
          font-size: 1.35rem;
          font-weight: 700;
          margin: 0.8rem 0 0.4rem;
        }
        .blog-admin-editor h3 {
          font-size: 1.15rem;
          font-weight: 700;
          margin: 0.7rem 0 0.35rem;
        }
        .blog-admin-editor p {
          margin: 0.4rem 0;
        }
        .blog-admin-editor ul {
          list-style: disc;
          padding-left: 1.25rem;
        }
        .blog-admin-editor ol {
          list-style: decimal;
          padding-left: 1.25rem;
        }
        .blog-admin-editor img,
        .blog-admin-editor video {
          max-width: 100%;
          border-radius: 0.75rem;
          margin: 0.6rem 0;
        }
      `}</style>
    </div>
  );
}

function ToolbarBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="rounded-lg p-1.5 text-stone-600 transition hover:bg-white hover:text-stone-900"
    >
      {children}
    </button>
  );
}
