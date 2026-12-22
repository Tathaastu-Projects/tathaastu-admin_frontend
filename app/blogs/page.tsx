"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { BlogRichTextEditor } from "@/components/blogs/BlogRichTextEditor";
import { parseApiJson } from "@/lib/parseApiJson";
import { BookOpen, Plus, Trash2 } from "lucide-react";

type BlogPost = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  tags: string[];
  status: string;
  publishedAt: string;
  coverImage: string;
  videoUrl: string;
  playbackUrl: string;
  seo?: { metaTitle?: string; metaDescription?: string };
};

const EMPTY: BlogPost = {
  _id: "",
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  author: "",
  tags: ["Journal"],
  status: "published",
  publishedAt: "",
  coverImage: "",
  videoUrl: "",
  playbackUrl: "",
  seo: { metaTitle: "", metaDescription: "" },
};

function mediaSrc(url?: string) {
  if (!url) return "";
  if (url.startsWith("blob:") || url.startsWith("/uploads/")) return url;
  return "";
}

function slugify(value: string) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function BlogsAdminPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [activeId, setActiveId] = useState("");
  const [draft, setDraft] = useState<BlogPost>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState("");
  const [videoPreviewUrl, setVideoPreviewUrl] = useState("");
  const coverInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fullPostCacheRef = useRef<Map<string, BlogPost>>(new Map());
  const selectSeqRef = useRef(0);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  useEffect(() => {
    if (!videoFile) {
      setVideoPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  const active = useMemo(
    () => posts.find((post) => post._id === activeId) || null,
    [posts, activeId],
  );

  function applyDraft(post: BlogPost) {
    setDraft({
      ...EMPTY,
      ...post,
      tags: post.tags?.length ? post.tags : ["Journal"],
      seo: post.seo || { metaTitle: "", metaDescription: "" },
    });
  }

  async function loadFullPost(id: string) {
    const cached = fullPostCacheRef.current.get(id);
    if (cached) return cached;
    const response = await fetch(`/api/store/admin/blogs/${id}`);
    const payload = await parseApiJson(response);
    if (!response.ok || !payload?.success || !payload?.data) {
      throw new Error(payload?.message || "Failed to load article");
    }
    const full = payload.data as BlogPost;
    fullPostCacheRef.current.set(id, full);
    return full;
  }

  async function load(selectId?: string) {
    const targetId = selectId || activeId || "";
    const url = targetId
      ? "/api/store/admin/blogs?summary=1"
      : "/api/store/admin/blogs?summary=1&includeFirst=1";
    const response = await fetch(url);
    const payload = await parseApiJson(response);
    if (!response.ok || !payload?.success) {
      throw new Error(payload?.message || "Failed to load blogs");
    }
    const list = (payload.data || []) as BlogPost[];
    setPosts(list);
    const nextId = targetId || list[0]?._id || "";
    const nextSummary = list.find((post) => post._id === nextId) || list[0];
    if (nextSummary) {
      setActiveId(nextSummary._id);
      const firstPost = payload.firstPost as BlogPost | null | undefined;
      if (firstPost && firstPost._id === nextSummary._id) {
        fullPostCacheRef.current.set(firstPost._id, firstPost);
        applyDraft(firstPost);
      } else {
        const cached = fullPostCacheRef.current.get(nextSummary._id);
        if (cached) {
          applyDraft(cached);
        } else {
          applyDraft(nextSummary);
          const full = await loadFullPost(nextSummary._id);
          applyDraft(full);
        }
      }
    } else {
      setActiveId("");
      setDraft(EMPTY);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load blogs");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function selectPost(post: BlogPost) {
    const seq = ++selectSeqRef.current;
    setActiveId(post._id);
    setCoverFile(null);
    setVideoFile(null);
    if (coverInputRef.current) coverInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
    setSaved("");
    setError("");

    const cached = fullPostCacheRef.current.get(post._id);
    if (cached) {
      setLoadingArticle(false);
      applyDraft(cached);
      return;
    }

    applyDraft(post);
    setLoadingArticle(true);
    try {
      const full = await loadFullPost(post._id);
      if (selectSeqRef.current === seq) {
        applyDraft(full);
      }
    } catch (err) {
      if (selectSeqRef.current === seq) {
        setError(err instanceof Error ? err.message : "Failed to load article");
      }
    } finally {
      if (selectSeqRef.current === seq) {
        setLoadingArticle(false);
      }
    }
  }

  async function createPost() {
    setSaving(true);
    setError("");
    setSaved("");
    try {
      const response = await fetch("/api/store/admin/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled blog post",
          status: "draft",
          tags: ["Journal"],
          content: "",
          excerpt: "",
        }),
      });
      const payload = await parseApiJson(response);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || "Failed to create blog");
      }
      const created = payload.data as BlogPost;
      fullPostCacheRef.current.set(created._id, created);
      setPosts((prev) => [created, ...prev]);
      setActiveId(created._id);
      setCoverFile(null);
      setVideoFile(null);
      if (coverInputRef.current) coverInputRef.current.value = "";
      if (videoInputRef.current) videoInputRef.current.value = "";
      applyDraft(created);
      setSaved("Draft created — add the article, cover image, then publish");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create blog");
    } finally {
      setSaving(false);
    }
  }

  async function uploadMedia(file: File) {
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/store/admin/blogs/media", { method: "POST", body });
    const payload = await parseApiJson(response);
    if (!response.ok || !payload?.success || !payload?.data?.url) {
      throw new Error(payload?.message || "Upload failed");
    }
    return String(payload.data.url);
  }

  async function savePost() {
    if (!draft._id) return;
    setSaving(true);
    setError("");
    setSaved("");
    try {
      let coverImage = draft.coverImage;
      let videoUrl = draft.videoUrl;
      let playbackUrl = draft.playbackUrl;
      if (coverFile) coverImage = await uploadMedia(coverFile);
      if (videoFile) {
        videoUrl = await uploadMedia(videoFile);
        playbackUrl = videoUrl;
      }
      const response = await fetch(`/api/store/admin/blogs/${draft._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          slug: draft.slug,
          excerpt: draft.excerpt,
          content: draft.content,
          author: draft.author,
          tags: draft.tags,
          status: draft.status,
          publishedAt: draft.publishedAt || new Date().toISOString(),
          coverImage,
          videoUrl,
          playbackUrl,
          seo: draft.seo,
        }),
      });
      const payload = await parseApiJson(response);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || "Failed to save blog");
      }
      const updated = payload.data as BlogPost;
      setCoverFile(null);
      setVideoFile(null);
      if (coverInputRef.current) coverInputRef.current.value = "";
      if (videoInputRef.current) videoInputRef.current.value = "";
      fullPostCacheRef.current.set(updated._id, updated);
      setPosts((prev) => prev.map((post) => (post._id === updated._id ? updated : post)));
      applyDraft(updated);
      setSaved("Blog saved. It will show in the standard article layout on the website.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save blog");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCoverImage() {
    if (!draft._id) return;
    const hasSavedImage = Boolean(mediaSrc(draft.coverImage));
    if (hasSavedImage && !window.confirm("Delete cover image from this blog post?")) return;

    setError("");
    setSaved("");
    if (!hasSavedImage) {
      setCoverFile(null);
      if (coverInputRef.current) coverInputRef.current.value = "";
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/store/admin/home-blogs/${draft._id}/image`, {
        method: "DELETE",
      });
      const payload = await parseApiJson(response);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || "Failed to delete cover image");
      }
      setCoverFile(null);
      if (coverInputRef.current) coverInputRef.current.value = "";
      setDraft((prev) => {
        const next = { ...prev, coverImage: "" };
        if (fullPostCacheRef.current.has(prev._id)) {
          fullPostCacheRef.current.set(prev._id, {
            ...fullPostCacheRef.current.get(prev._id)!,
            coverImage: "",
          });
        }
        return next;
      });
      setPosts((prev) =>
        prev.map((post) => (post._id === draft._id ? { ...post, coverImage: "" } : post)),
      );
      setSaved("Cover image deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete cover image");
    } finally {
      setSaving(false);
    }
  }

  async function deleteFeaturedVideo() {
    if (!draft._id) return;
    const hasSavedVideo = Boolean(mediaSrc(draft.playbackUrl || draft.videoUrl));
    if (hasSavedVideo && !window.confirm("Delete featured video from this blog post?")) return;

    setError("");
    setSaved("");
    if (!hasSavedVideo) {
      setVideoFile(null);
      if (videoInputRef.current) videoInputRef.current.value = "";
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/store/admin/home-blogs/${draft._id}/video`, {
        method: "DELETE",
      });
      const payload = await parseApiJson(response);
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || "Failed to delete featured video");
      }
      setVideoFile(null);
      if (videoInputRef.current) videoInputRef.current.value = "";
      setDraft((prev) => {
        const next = { ...prev, videoUrl: "", playbackUrl: "" };
        if (fullPostCacheRef.current.has(prev._id)) {
          fullPostCacheRef.current.set(prev._id, {
            ...fullPostCacheRef.current.get(prev._id)!,
            videoUrl: "",
            playbackUrl: "",
          });
        }
        return next;
      });
      setPosts((prev) =>
        prev.map((post) =>
          post._id === draft._id ? { ...post, videoUrl: "", playbackUrl: "" } : post,
        ),
      );
      setSaved("Featured video deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete featured video");
    } finally {
      setSaving(false);
    }
  }

  async function deletePost() {
    if (!draft._id) return;
    if (!window.confirm(`Delete "${draft.title || "this post"}"?`)) return;
    const deletedId = draft._id;
    const response = await fetch(`/api/store/admin/blogs/${deletedId}`, { method: "DELETE" });
    const payload = await parseApiJson(response);
    if (!response.ok || !payload?.success) {
      setError(payload?.message || "Failed to delete blog");
      return;
    }
    fullPostCacheRef.current.delete(deletedId);
    const remaining = posts.filter((post) => post._id !== deletedId);
    setPosts(remaining);
    setSaved("Blog deleted");
    if (remaining[0]) {
      await selectPost(remaining[0]);
    } else {
      setActiveId("");
      setDraft(EMPTY);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand-maroon/20 bg-white/80 px-3 py-1 text-xs font-medium text-brand-maroon">
              <BookOpen className="h-3.5 w-3.5" />
              Website blog
            </div>
            <h1 className="font-serif text-3xl font-semibold text-brand-deepMaroon">Blogs</h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-600">
              Write full articles with headings, lists, images, and videos. Cover photos still appear
              on the homepage Blog cards.
            </p>
          </div>
          <button
            type="button"
            onClick={createPost}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-maroon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            New post
          </button>
        </div>

        {error ? (
          <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>
        ) : null}
        {saved ? (
          <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{saved}</p>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-[24px] border border-white/80 bg-white/90 p-3 shadow-sm">
            {loading ? <p className="px-2 py-3 text-sm text-stone-500">Loading…</p> : null}
            <div className="space-y-1">
              {posts.map((post) => (
                <button
                  key={post._id}
                  type="button"
                  onClick={() => selectPost(post)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-sm ${
                    post._id === activeId ? "bg-brand-maroon text-white" : "hover:bg-stone-50"
                  }`}
                >
                  <span className="block font-medium">{post.title || "Untitled"}</span>
                  <span className={`text-xs ${post._id === activeId ? "text-white/80" : "text-stone-500"}`}>
                    {post.status === "draft" ? "Draft" : "Published"}
                  </span>
                </button>
              ))}
            </div>
            {!loading && !posts.length ? (
              <p className="px-2 py-3 text-sm text-stone-500">No posts yet.</p>
            ) : null}
          </aside>

          {active || draft._id ? (
            <section className="space-y-4 rounded-[24px] border border-white/80 bg-white/90 p-4 shadow-sm">
              <div className="grid gap-3 md:grid-cols-2">
                <label className="text-sm text-stone-700">
                  Title
                  <input
                    value={draft.title}
                    onChange={(event) => {
                      const nextTitle = event.target.value;
                      setDraft((prev) => {
                        const prevAutoSlug = slugify(prev.title);
                        const shouldSyncSlug = !prev.slug || prev.slug === prevAutoSlug;
                        return {
                          ...prev,
                          title: nextTitle,
                          slug: shouldSyncSlug ? slugify(nextTitle) : prev.slug,
                        };
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
                <label className="text-sm text-stone-700">
                  Slug
                  <input
                    value={draft.slug}
                    onChange={(event) => setDraft((prev) => ({ ...prev, slug: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
                <label className="text-sm text-stone-700">
                  Author
                  <input
                    value={draft.author}
                    onChange={(event) => setDraft((prev) => ({ ...prev, author: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
                <label className="text-sm text-stone-700">
                  Tags
                  <input
                    value={draft.tags.join(", ")}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        tags: event.target.value.split(",").map((item) => item.trim()).filter(Boolean),
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
                <label className="text-sm text-stone-700">
                  Status
                  <select
                    value={draft.status}
                    onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </label>
                <label className="text-sm text-stone-700">
                  Publish date
                  <input
                    type="date"
                    value={(draft.publishedAt || "").slice(0, 10)}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        publishedAt: event.target.value
                          ? new Date(`${event.target.value}T09:00:00`).toISOString()
                          : "",
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
              </div>

              <label className="block text-sm text-stone-700">
                Excerpt
                <textarea
                  value={draft.excerpt}
                  onChange={(event) => setDraft((prev) => ({ ...prev, excerpt: event.target.value }))}
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </label>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="text-sm text-stone-700">Article</p>
                  {loadingArticle ? (
                    <span className="text-xs text-stone-500">Loading article…</span>
                  ) : null}
                </div>
                <BlogRichTextEditor
                  value={draft.content}
                  onChange={(content) => setDraft((prev) => ({ ...prev, content }))}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-stone-200 p-3 text-sm text-stone-700">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">Cover image</span>
                    {coverPreviewUrl || mediaSrc(draft.coverImage) ? (
                      <button
                        type="button"
                        onClick={deleteCoverImage}
                        disabled={saving}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete image
                      </button>
                    ) : null}
                  </div>
                  {coverPreviewUrl || mediaSrc(draft.coverImage) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverPreviewUrl || mediaSrc(draft.coverImage)}
                      alt=""
                      className="mt-2 h-32 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="mt-2 flex h-32 items-center justify-center rounded-xl bg-stone-100 text-xs text-stone-400">
                      No cover image selected
                    </div>
                  )}
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100">
                    Select image
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(event) => setCoverFile(event.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-stone-200 p-3 text-sm text-stone-700">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">Featured video</span>
                    {videoPreviewUrl || mediaSrc(draft.playbackUrl || draft.videoUrl) ? (
                      <button
                        type="button"
                        onClick={deleteFeaturedVideo}
                        disabled={saving}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete video
                      </button>
                    ) : null}
                  </div>
                  {videoPreviewUrl || mediaSrc(draft.playbackUrl || draft.videoUrl) ? (
                    <video
                      key={videoPreviewUrl || mediaSrc(draft.playbackUrl || draft.videoUrl)}
                      src={videoPreviewUrl || mediaSrc(draft.playbackUrl || draft.videoUrl)}
                      controls
                      preload="none"
                      className="mt-2 h-32 w-full rounded-xl bg-black object-cover"
                    />
                  ) : (
                    <div className="mt-2 flex h-32 items-center justify-center rounded-xl bg-stone-100 text-xs text-stone-400">
                      No featured video selected
                    </div>
                  )}
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100">
                    Select video
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      className="sr-only"
                      onChange={(event) => setVideoFile(event.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="text-sm text-stone-700">
                  SEO title
                  <input
                    value={draft.seo?.metaTitle || ""}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        seo: { ...prev.seo, metaTitle: event.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
                <label className="text-sm text-stone-700">
                  SEO description
                  <input
                    value={draft.seo?.metaDescription || ""}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        seo: { ...prev.seo, metaDescription: event.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={savePost}
                  disabled={saving}
                  className="rounded-xl bg-brand-maroon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save article"}
                </button>
                <button
                  type="button"
                  onClick={deletePost}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-[24px] border border-dashed border-brand-maroon/25 bg-white/70 p-8 text-sm text-stone-500">
              Create a post to start writing.
            </section>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
