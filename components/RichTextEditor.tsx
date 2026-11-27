"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, Underline, List, ListOrdered, RemoveFormatting } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  className?: string;
};

function run(command: string, value?: string) {
  document.execCommand(command, false, value);
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write here…",
  minHeight = "7rem",
  className,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const lastHtml = useRef(value);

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

  return (
    <div className={cn("overflow-hidden rounded-xl border border-stone-200 bg-white", className)}>
      <div className="flex flex-wrap items-center gap-0.5 border-b border-stone-200 bg-stone-50 px-1.5 py-1">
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
        <span className="mx-1 h-4 w-px bg-stone-200" />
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
          className="product-rich-editor px-3 py-2.5 text-sm text-stone-800 outline-none focus:ring-2 focus:ring-inset focus:ring-brand-maroon/20"
          style={{ minHeight }}
        />
      </div>

      <style jsx global>{`
        .product-rich-editor ul {
          list-style: disc;
          padding-left: 1.25rem;
          margin: 0.35rem 0;
        }
        .product-rich-editor ol {
          list-style: decimal;
          padding-left: 1.25rem;
          margin: 0.35rem 0;
        }
        .product-rich-editor li {
          margin: 0.15rem 0;
        }
        .product-rich-editor p {
          margin: 0.35rem 0;
        }
        .product-rich-editor b,
        .product-rich-editor strong {
          font-weight: 700;
        }
        .product-rich-editor i,
        .product-rich-editor em {
          font-style: italic;
        }
        .product-rich-editor u {
          text-decoration: underline;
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
