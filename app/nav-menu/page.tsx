"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuthStore } from "@/store/authStore";

type ProductHit = { _id: string; title: string; slug: string; status?: string };

type NavLink = {
  type: "product" | "page";
  productId?: string;
  label: string;
  href?: string;
  kind?: "subheading";
  productTitle?: string;
  productSlug?: string;
  productStatus?: string;
};

type NavColumn = { title: string; href: string; links: NavLink[] };
type NavItem = { id: string; label: string; href: string; layout?: "mega" | ""; columns: NavColumn[] };

const PRODUCT_CATEGORIES: [string, string][] = [
  ["crystal-bracelets", "Crystal Bracelets"],
  ["rudraksha", "Rudraksha"],
  ["crystal-anklets", "Crystal Anklets"],
  ["tumbles", "Tumbles"],
  ["crystal-trees", "Crystal Trees"],
  ["pyramids", "Pyramids"],
  ["loose-stones", "Loose Stones"],
  ["mala", "Mala"],
  ["photo-frames", "Photo Frames"],
  ["other", "Other"],
];

function categorySlug(href: string) {
  const slug = String(href || "").replace(/^\//, "").split("/")[0];
  return PRODUCT_CATEGORIES.some(([id]) => id === slug) ? slug : "";
}

function isShopAll(item: { id?: string; label?: string }) {
  return item.id === "shop-all" || String(item.label || "").trim().toLowerCase() === "shop all";
}

type PageChoice = { href: string; label: string; group: string };

const PAGE_CHOICES: PageChoice[] = [
  ...PRODUCT_CATEGORIES.filter(([id]) => id !== "other").map(([id, name]) => ({
    href: `/${id}`,
    label: name,
    group: "Category pages",
  })),
  { href: "/collections/zodiac-bracelets", label: "Zodiac Sign Bracelets", group: "Collection pages" },
  { href: "/collections/indonesian-rudraksha", label: "Indonesian Rudraksha", group: "Collection pages" },
  { href: "/collections/nepali-rudraksha", label: "Nepali Rudraksha", group: "Collection pages" },
  { href: "/collections/rudraksha-accessories", label: "Rudraksha Accessories", group: "Collection pages" },
  { href: "/shop", label: "Shop", group: "Other pages" },
];

function mergePages(extra: PageChoice[]) {
  const byHref = new Map<string, PageChoice>();
  for (const page of [...PAGE_CHOICES, ...extra]) {
    if (!byHref.has(page.href)) byHref.set(page.href, page);
  }
  return [...byHref.values()];
}

function PageSelect({
  value,
  onChange,
  pages,
  allowSameAsCategory,
  categoryHref,
}: {
  value: string;
  onChange: (href: string) => void;
  pages: PageChoice[];
  allowSameAsCategory?: boolean;
  categoryHref?: string;
}) {
  const groups = [...new Set(pages.map((page) => page.group))];
  const known = !value || pages.some((page) => page.href === value);
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
    >
      {allowSameAsCategory ? (
        <option value="">Same as category page{categoryHref ? ` (${categoryHref})` : ""}</option>
      ) : (
        <option value="">Choose a page</option>
      )}
      {!known ? <option value={value}>{value}</option> : null}
      {groups.map((group) => (
        <optgroup key={group} label={group}>
          {pages
            .filter((page) => page.group === group)
            .map((page) => (
              <option key={page.href} value={page.href}>
                {page.label}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}

function adminHeaders(token: string | null, json = false): HeadersInit {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function moveItem<T>(list: T[], index: number, dir: -1 | 1) {
  const next = index + dir;
  if (next < 0 || next >= list.length) return list;
  const copy = list.slice();
  const [row] = copy.splice(index, 1);
  copy.splice(next, 0, row);
  return copy;
}

function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}`;
}

export default function NavMenuPage() {
  const token = useAuthStore((s) => s.token);
  const [items, setItems] = useState<NavItem[]>([]);
  const [saved, setSaved] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [lists, setLists] = useState<Record<string, ProductHit[]>>({});
  const [pickedCategory, setPickedCategory] = useState<Record<string, string>>({});
  const [narrow, setNarrow] = useState<Record<string, string>>({});
  const [openHeading, setOpenHeading] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState<string | null>(null);
  const [openAuto, setOpenAuto] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ kind: "heading"; index: number } | { kind: "category" } | null>(null);
  const [pages, setPages] = useState<PageChoice[]>(PAGE_CHOICES);
  const loadedCategories = useState<Set<string>>(() => new Set())[0];

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/store/admin/nav-menu", { headers: adminHeaders(token) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Could not load menu");
      setItems(json.data.items || []);
      setSaved(Boolean(json.data.saved));
      setActive(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load menu");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    fetch("/api/store/collections")
      .then((res) => res.json())
      .then((json) => {
        const extra = (Array.isArray(json.data) ? json.data : [])
          .filter((row: { slug?: string }) => row.slug)
          .map((row: { slug: string; title?: string }) => ({
            href: `/collections/${row.slug}`,
            label: row.title || row.slug,
            group: "Collection pages",
          }));
        setPages(mergePages(extra));
      })
      .catch(() => undefined);
  }, []);

  const loadCategory = useCallback(async (cat: string) => {
    if (!cat || loadedCategories.has(cat)) return;
    loadedCategories.add(cat);
    try {
      const res = await fetch(
        `/api/products?status=listed&limit=200&category=${encodeURIComponent(cat)}`,
      );
      const json = await res.json();
      setLists((prev) => ({ ...prev, [cat]: Array.isArray(json.data) ? json.data : [] }));
    } catch {
      loadedCategories.delete(cat);
    }
  }, [loadedCategories]);

  const category = items[active];

  useEffect(() => {
    if (!category || openHeading == null) return;
    const col = category.columns[openHeading];
    if (!col) return;
    const key = `${category.id}-${openHeading}`;
    if (addOpen !== key) return;
    const selected = pickedCategory[key] ?? (categorySlug(col.href) || categorySlug(category.href));
    if (selected) loadCategory(selected);
  }, [category, openHeading, addOpen, pickedCategory, loadCategory]);

  function updateCategory(patch: Partial<NavItem>) {
    setItems((prev) => prev.map((item, i) => (i === active ? { ...item, ...patch } : item)));
  }

  function updateColumn(index: number, patch: Partial<NavColumn>) {
    if (!category) return;
    const columns = category.columns.map((col, i) => (i === index ? { ...col, ...patch } : col));
    updateCategory({ columns });
  }

  function updateLink(columnIndex: number, linkIndex: number, patch: Partial<NavLink>) {
    if (!category) return;
    const columns = category.columns.map((col, i) => {
      if (i !== columnIndex) return col;
      return {
        ...col,
        links: col.links.map((link, n) => (n === linkIndex ? { ...link, ...patch } : link)),
      };
    });
    updateCategory({ columns });
  }

  function addProduct(columnIndex: number, product: ProductHit) {
    if (!category) return;
    const columns = category.columns.map((col, i) => {
      if (i !== columnIndex) return col;
      if (col.links.some((link) => link.productId === product._id)) return col;
      return {
        ...col,
        links: [
          ...col.links,
          {
            type: "product" as const,
            productId: product._id,
            label: "",
            productTitle: product.title,
            productSlug: product.slug,
            productStatus: product.status || "listed",
          },
        ],
      };
    });
    updateCategory({ columns });
  }

  async function save() {
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const res = await fetch("/api/store/admin/nav-menu", {
        method: "PUT",
        headers: adminHeaders(token, true),
        body: JSON.stringify({ items }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Save failed");
        return;
      }
      setItems(json.data.items || []);
      setSaved(true);
      setMessage("Saved. The store dropdown now uses this list.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="min-h-[calc(100vh-8rem)] bg-brand-softCream p-6 pb-24 md:p-8 md:pb-24">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dropdown menu</h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-600">
              Pick the real product for each menu row. The store opens that product, so a different slug on live does not matter.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-spiritual-darkPurple px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save menu"}
            </button>
          </div>
        </div>

        {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
        {message ? <p className="mb-3 text-sm text-green-700">{message}</p> : null}
        {!loading && !saved ? (
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This is the current dropdown. Save it once, then every change here is what the store shows.
          </p>
        ) : null}

        {loading ? (
          <p className="text-sm text-gray-500">Loading menu…</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
            <aside className="rounded-xl border border-gray-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Categories</p>
                <button
                  type="button"
                  className="text-xs font-semibold text-spiritual-darkPurple"
                  onClick={() => {
                    setItems((prev) => [
                      ...prev,
                      { id: newId("cat"), label: "New category", href: "", columns: [] },
                    ]);
                    setActive(items.length);
                  }}
                >
                  Add
                </button>
              </div>
              <div className="space-y-1">
                {items.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActive(index);
                      setOpenHeading(null);
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                      index === active ? "bg-spiritual-lightGold font-semibold" : "hover:bg-gray-50"
                    }`}
                  >
                    {item.label || "Untitled"}
                  </button>
                ))}
              </div>
            </aside>

            {category ? (
              <section className="space-y-4">
                <div className="rounded-xl border border-gray-200 bg-white p-4">
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-sm">
                      <span className="mb-1 block text-gray-600">Category name</span>
                      <input
                        value={category.label}
                        onChange={(e) => updateCategory({ label: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      />
                    </label>
                    <label className="text-sm">
                      <span className="mb-1 block text-gray-600">Category page</span>
                      <PageSelect
                        value={category.href}
                        pages={pages}
                        onChange={(href) => updateCategory({ href })}
                      />
                    </label>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                    {isShopAll(category) ? (
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={category.layout === "mega"}
                          onChange={(e) => updateCategory({ layout: e.target.checked ? "mega" : "" })}
                        />
                        Wide menu (Shop All)
                      </label>
                    ) : null}
                    <button type="button" className="text-gray-600" onClick={() => setItems((prev) => moveItem(prev, active, -1))}>
                      Move up
                    </button>
                    <button type="button" className="text-gray-600" onClick={() => setItems((prev) => moveItem(prev, active, 1))}>
                      Move down
                    </button>
                    <button
                      type="button"
                      className="text-red-600"
                      onClick={() => setPendingDelete({ kind: "category" })}
                    >
                      Delete category
                    </button>
                  </div>
                </div>

                {isShopAll(category) ? (
                  <div className="rounded-xl border border-gray-300 bg-white p-4">
                    <p className="text-sm font-semibold text-gray-900">Included automatically</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Every heading and product from the other categories appears here. Add a heading below only when you need something extra.
                    </p>
                    <div className="mt-3 space-y-2">
                      {items.filter((_, index) => index !== active).map((item) => {
                        const headings = item.columns.filter((col) => col.links.some((link) => link.type === "product" || link.type === "page"));
                        const count = headings.reduce((sum, col) => sum + col.links.filter((link) => link.type === "product").length, 0);
                        if (!headings.length) return null;
                        const key = item.id;
                        const shown = openAuto === key;
                        return (
                          <div key={item.id} className="overflow-hidden rounded-lg border border-gray-200">
                            <button
                              type="button"
                              onClick={() => setOpenAuto(shown ? null : key)}
                              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm"
                            >
                              <span className="font-medium text-gray-900">{item.label}</span>
                              <span className="text-xs text-gray-500">{count} products · {shown ? "Close" : "Open"}</span>
                            </button>
                            {shown ? (
                              <div className="space-y-2 border-t border-gray-100 px-3 py-2">
                                {headings.map((col, index) => (
                                  <div key={`${item.id}-${index}`}>
                                    {col.title ? <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{col.title}</p> : null}
                                    <ul className="mt-1 space-y-0.5">
                                      {col.links.filter((link) => link.type === "product").map((link, n) => (
                                        <li key={`${index}-${n}`} className="text-sm text-gray-700">{link.productTitle || link.label || "Product"}</li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-3">
                {category.columns.map((col, columnIndex) => {
                  if (
                    isShopAll(category) &&
                    items.some(
                      (item, index) =>
                        index !== active && item.label.trim().toLowerCase() === (col.title || "").trim().toLowerCase(),
                    )
                  ) {
                    return null;
                  }
                  const open = openHeading === columnIndex;
                  const productCount = col.links.filter((link) => link.type === "product").length;
                  return (
                  <div key={`${category.id}-${columnIndex}`} className="overflow-hidden rounded-xl border border-gray-300 bg-white shadow-sm">
                    <div className="flex items-stretch border-l-4 border-spiritual-darkPurple bg-gray-50">
                    <button
                      type="button"
                      onClick={() => setOpenHeading(open ? null : columnIndex)}
                      className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-spiritual-darkPurple text-xs font-bold text-white">
                        {columnIndex + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                          Heading {columnIndex + 1} of {category.columns.length}
                        </span>
                        <span className="block truncate text-sm font-semibold text-gray-900">
                          {col.title || "Untitled heading"}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-gray-500">{productCount} products</span>
                      <span className="shrink-0 text-xs font-semibold text-spiritual-darkPurple">{open ? "Close" : "Open"}</span>
                    </button>
                    <button
                      type="button"
                      className="shrink-0 px-4 text-sm text-red-600"
                      onClick={() => setPendingDelete({ kind: "heading", index: columnIndex })}
                    >
                      Delete
                    </button>
                    </div>
                    {open ? (
                    <div className="border-t border-gray-200 p-4">
                    <label className="block text-sm">
                      <span className="mb-1 block text-gray-600">Heading name</span>
                      <input
                        value={col.title}
                        placeholder="Leave empty for a simple list"
                        onChange={(e) => updateColumn(columnIndex, { title: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      />
                    </label>

                    <div className="mt-3 space-y-2">
                      {col.links.map((link, linkIndex) => (
                        <div key={`${columnIndex}-${linkIndex}`} className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                          {link.type === "page" ? (
                            <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                              <input
                                value={link.label}
                                onChange={(e) => updateLink(columnIndex, linkIndex, { label: e.target.value })}
                                placeholder="Link label"
                                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />
                              <PageSelect
                                value={link.href || ""}
                                pages={pages}
                                onChange={(href) => updateLink(columnIndex, linkIndex, { href })}
                              />
                              <button
                                type="button"
                                className="text-sm text-red-600"
                                onClick={() =>
                                  updateColumn(columnIndex, {
                                    links: col.links.filter((_, n) => n !== linkIndex),
                                  })
                                }
                              >
                                Remove
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {link.productTitle || "Product not found"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {link.productSlug ? `/product/${link.productSlug}` : "No slug"}
                                  {link.productStatus && link.productStatus !== "listed"
                                    ? ` · ${link.productStatus}`
                                    : ""}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  value={link.label}
                                  onChange={(e) => updateLink(columnIndex, linkIndex, { label: e.target.value })}
                                  placeholder="Menu label"
                                  className="w-48 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                />
                                <button
                                  type="button"
                                  className="text-sm text-red-600"
                                  onClick={() =>
                                    updateColumn(columnIndex, {
                                      links: col.links.filter((_, n) => n !== linkIndex),
                                    })
                                  }
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 overflow-hidden rounded-lg border border-gray-200">
                      {(() => {
                        const key = `${category.id}-${columnIndex}`;
                        const pickerOpen = addOpen === key;
                        const selected = pickedCategory[key] ?? (categorySlug(col.href) || categorySlug(category.href));
                        const text = (narrow[key] || "").trim().toLowerCase();
                        const catalog = (lists[selected] || []).filter((product) => {
                          if (!text) return true;
                          return `${product.title} ${product.slug}`.toLowerCase().includes(text);
                        });
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => setAddOpen(pickerOpen ? null : key)}
                              className="flex w-full items-center justify-between bg-gray-50 px-3 py-2.5 text-left text-sm font-semibold text-gray-800"
                            >
                              <span>Add a product</span>
                              <span className="text-xs font-semibold text-spiritual-darkPurple">{pickerOpen ? "Close" : "Open"}</span>
                            </button>
                            {pickerOpen ? (
                              <div className="border-t border-gray-200 p-3">
                                <div className="grid gap-2 md:grid-cols-2">
                                  <select
                                    value={selected}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setPickedCategory((prev) => ({ ...prev, [key]: value }));
                                      if (value) loadCategory(value);
                                    }}
                                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                  >
                                    <option value="">Choose category</option>
                                    {PRODUCT_CATEGORIES.map(([id, name]) => (
                                      <option key={id} value={id}>
                                        {name}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    value={narrow[key] || ""}
                                    onChange={(e) => setNarrow((prev) => ({ ...prev, [key]: e.target.value }))}
                                    placeholder="Narrow the list, any word is enough"
                                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                  />
                                </div>
                                {selected ? (
                                  <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-gray-100 bg-white">
                                    {catalog.length > 0 ? (
                                      catalog.map((product) => {
                                        const added = col.links.some((link) => link.productId === product._id);
                                        return (
                                          <button
                                            key={product._id}
                                            type="button"
                                            disabled={added}
                                            className="flex w-full items-center justify-between gap-3 border-b border-gray-100 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-gray-50 disabled:bg-gray-50"
                                            onClick={() => addProduct(columnIndex, product)}
                                          >
                                            <span>
                                              <span className="font-medium">{product.title}</span>
                                              <span className="mt-0.5 block text-xs text-gray-500">{product.slug}</span>
                                            </span>
                                            <span className={added ? "text-xs text-gray-400" : "text-xs font-semibold text-spiritual-darkPurple"}>
                                              {added ? "Added" : "Add"}
                                            </span>
                                          </button>
                                        );
                                      })
                                    ) : (
                                      <p className="px-3 py-2 text-sm text-gray-500">
                                        {lists[selected] ? "No product in this list." : "Loading products…"}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <p className="mt-2 text-sm text-gray-500">Choose a category to see its products.</p>
                                )}
                              </div>
                            ) : null}
                          </>
                        );
                      })()}
                    </div>
                    </div>
                    ) : null}
                  </div>
                  );
                })}
                </div>

                <button
                  type="button"
                  className="rounded-lg border border-dashed border-gray-400 px-4 py-2 text-sm"
                  onClick={() => {
                    setOpenHeading(category.columns.length);
                    updateCategory({
                      columns: [...category.columns, { title: "New heading", href: "", links: [] }],
                    });
                  }}
                >
                  {isShopAll(category) ? "Add extra heading" : "Add heading"}
                </button>
              </section>
            ) : (
              <p className="text-sm text-gray-500">Add a category to start the menu.</p>
            )}
          </div>
        )}
        {pendingDelete && category && (pendingDelete.kind === "category" || category.columns[pendingDelete.index]) ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setPendingDelete(null)}
          >
            <div
              className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-semibold text-gray-900">
                {pendingDelete.kind === "category" ? "Delete this category?" : "Delete this heading?"}
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                “{pendingDelete.kind === "category"
                  ? category.label || "Untitled category"
                  : category.columns[pendingDelete.index].title || "Untitled heading"}” will be removed from the menu. The products stay in the catalog.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
                  onClick={() => setPendingDelete(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
                  onClick={() => {
                    if (pendingDelete.kind === "category") {
                      setItems((prev) => prev.filter((_, i) => i !== active));
                      setActive(0);
                      setOpenHeading(null);
                    } else {
                      updateCategory({ columns: category.columns.filter((_, i) => i !== pendingDelete.index) });
                      setOpenHeading(null);
                    }
                    setPendingDelete(null);
                  }}
                >
                  {pendingDelete.kind === "category" ? "Delete category" : "Delete heading"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
        <div className="fixed bottom-0 left-64 right-0 z-30 flex items-center justify-between gap-3 border-t border-gray-200 bg-white px-6 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
          <p className={`text-sm ${error ? "text-red-600" : message ? "text-green-700" : "text-gray-600"}`}>
            {message || error || "Changes stay here until you save."}
          </p>
          <button
            type="button"
            onClick={save}
            disabled={saving || loading}
            className="rounded-lg bg-spiritual-darkPurple px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save menu"}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
