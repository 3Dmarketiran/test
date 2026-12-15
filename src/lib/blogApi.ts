import { useEffect, useState } from "react";
import { PUBLIC_BLOG_API } from "./config";
import { BLOG_POSTS, type BlogPost, type BlogSection } from "./blog";

/** Backend posts are plain text: "## heading" starts a section, blank lines split paragraphs. */
export function parseBlogContent(content: string): BlogSection[] {
  const sections: BlogSection[] = [];
  let current: BlogSection = { heading: "", paragraphs: [] };
  const flush = () => { if (current.heading || current.paragraphs.length) sections.push(current); };
  for (const block of content.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const text = block.trim();
    if (!text) continue;
    if (text.startsWith("## ")) {
      flush();
      const [first, ...rest] = text.split("\n");
      current = { heading: first.replace(/^##\s+/, "").trim(), paragraphs: [] };
      const body = rest.join(" ").trim();
      if (body) current.paragraphs.push(body);
    } else {
      current.paragraphs.push(text.replace(/\n/g, " "));
    }
  }
  flush();
  return sections;
}

type ApiPost = { updatedAt?: string; slug: string; title: string; excerpt: string; readMinutes: number; publishedAt: string | null; createdAt: string; content?: string; coverUrl?: string | null };

function toPost(p: ApiPost): BlogPost {
  return {
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    date: p.publishedAt || p.createdAt,
    modified: p.updatedAt,
    image: p.coverUrl || null,
    readMinutes: p.readMinutes,
    sections: p.content ? parseBlogContent(p.content) : [],
  };
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}

/** Live posts from the backend; static starter posts are only a fallback if the API is unreachable or empty. */
export function useBlogPosts() {
  const [posts, setPosts] = useState<BlogPost[]>(BLOG_POSTS);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const c = new AbortController();
    getJson<{ posts: ApiPost[] }>(PUBLIC_BLOG_API, c.signal)
      .then((r) => { if (r.posts?.length) setPosts(r.posts.map(toPost)); })
      .catch(() => undefined)
      .finally(() => setLoading(false));
    return () => c.abort();
  }, []);
  return { posts, loading };
}

export function useBlogPost(slug: string | undefined) {
  const staticPost = BLOG_POSTS.find((p) => p.slug === slug);
  const [post, setPost] = useState<BlogPost | undefined>(staticPost);
  const [loading, setLoading] = useState(Boolean(slug));
  useEffect(() => {
    if (!slug) { setLoading(false); return; }
    const c = new AbortController();
    setPost(BLOG_POSTS.find((p) => p.slug === slug));
    setLoading(true);
    getJson<{ post: ApiPost }>(`${PUBLIC_BLOG_API}/${encodeURIComponent(slug)}`, c.signal)
      .then((r) => setPost(toPost(r.post)))
      .catch(() => undefined)
      .finally(() => setLoading(false));
    return () => c.abort();
  }, [slug]);
  return { post, loading };
}
