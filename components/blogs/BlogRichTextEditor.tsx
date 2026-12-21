"use client";

import { useEffect, useRef } from "react";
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
  Underline,
  Video,
} from "lucide-react";
import { parseApiJson } from "@/lib/parseApiJson";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

function run(command: string, commandValue?: string) {
  document.execCommand(command, false, commandValue);
}

export function BlogRichTextEditor({
  value,
  onChange,
  placeholder = "Write the article…",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const lastHtml = useRef(value);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value !== lastHtml.current && el.innerHTML !== value) {
      el.innerHTML = value || "";
      lastHtml.current = value;
    }
  }, [value]);

  function emit() {
    const el = ref.current;
    if (!el) return;
    const html = el.innerHTML === "<br>" ? "" : el.innerHTML;
    lastHtml.current = html;
    onChange(html);
  }

  function apply(command: string, commandValue?: string) {
    ref.current?.focus();
    run(command, commandValue);
    emit();
  }

  async function uploadAndInsert(file: File, kind: "image" | "video") {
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
      run("insertHTML", `<p><video src="${url}" controls playsinline></video></p>`);
    } else {
      run("insertHTML", `<p><img src="${url}" alt=""></p>`);
    }
    emit();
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
        <ToolbarBtn label="Insert video" onClick={() => videoInput.current?.click()}>
          <Video className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn label="Clear formatting" onClick={() => apply("removeFormat")}>
          <RemoveFormatting className="h-3.5 w-3.5" />
        </ToolbarBtn>
      </div>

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
