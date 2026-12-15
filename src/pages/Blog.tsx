import React from "react";
import { Link, useParams } from "react-router-dom";
import { useBlogPosts, useBlogPost } from "../lib/blogApi";
import { useSeo } from "../lib/seo";
import NotFound from "./NotFound";

const fmt = (iso: string) => new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(new Date(iso));
const num = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export function BlogList() {
  const { posts } = useBlogPosts();
  useSeo({ title: "بلاگ 3DMarketIran | آموزش و نکته‌های 3D و AR", description: "مقاله‌های آموزشی درباره‌ی مدل سه‌بعدی، واقعیت افزوده و فروش آنلاین محصول با 3DMarketIran.", canonicalPath: "/blog/" });
  return (
    <section className="section"><div className="container">
      <div className="section-head"><div><h1>بلاگ</h1><p>نکته‌ها و آموزش‌های 3D و واقعیت افزوده</p></div></div>
      <div className="blog-grid">
        {posts.map((post) => (
          <Link key={post.slug} to={`/blog/${post.slug}/`} className="blog-card">
            <span className="blog-card__meta">{fmt(post.date)} · {num(post.readMinutes)} دقیقه مطالعه</span>
            <h2>{post.title}</h2>
            <p>{post.excerpt}</p>
            <span className="blog-card__more">ادامه‌ی مطلب ←</span>
          </Link>
        ))}
      </div>
    </div></section>
  );
}

export function BlogPostPage() {
  const { slug } = useParams();
  const { post, loading } = useBlogPost(slug);
  const site = "https://3dmarketiran.ir";
  const articleSchema = post ? {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BlogPosting", "@id": `${site}/blog/${post.slug}/#article`, mainEntityOfPage: { "@type": "WebPage", "@id": `${site}/blog/${post.slug}/` }, headline: post.title, description: post.excerpt, inLanguage: "fa-IR", datePublished: post.date, dateModified: post.modified || post.date, timeRequired: `PT${post.readMinutes}M`, image: [post.image || `${site}/assets/logo-icon-512.png`], author: { "@type": "Organization", "@id": `${site}/#organization`, name: "3DMarketIran" }, publisher: { "@id": `${site}/#organization` } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "خانه", item: `${site}/` },
        { "@type": "ListItem", position: 2, name: "بلاگ", item: `${site}/blog/` },
        { "@type": "ListItem", position: 3, name: post.title, item: `${site}/blog/${post.slug}/` },
      ] },
    ],
  } : null;
  useSeo({ enabled: Boolean(post), title: post ? `${post.title} | بلاگ 3DMarketIran` : "مقاله پیدا نشد", description: post?.excerpt, image: post?.image, ogType: "article", canonicalPath: post ? `/blog/${post.slug}/` : undefined, noIndex: !post, structuredData: articleSchema });
  const { posts: allPosts } = useBlogPosts();
  const related = allPosts.filter((p) => p.slug !== post?.slug).slice(0, 3);
  if (!post && loading) return <section className="section"><div className="container"><p>در حال بارگذاری…</p></div></section>;
  if (!post) return <NotFound />;
  return (
    <section className="section"><div className="container">
      <article className="article">
        <Link to="/blog/" className="article__back">← بازگشت به بلاگ</Link>
        <span className="blog-card__meta">{fmt(post.date)} · {num(post.readMinutes)} دقیقه مطالعه</span>
        <h1>{post.title}</h1>
        <p className="article__lead">{post.excerpt}</p>
        {post.sections.map((s) => (
          <div key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map((t, i) => <p key={i}>{t}</p>)}</div>
        ))}
      </article>
        {related.length > 0 && (
          <aside className="article__related">
            <h2>مقاله‌های مرتبط</h2>
            <ul>{related.map((r) => <li key={r.slug}><Link to={`/blog/${r.slug}/`}>{r.title}</Link></li>)}</ul>
            <p><Link to="/products/">مشاهده فروشگاه‌ها و محصولات سه‌بعدی ←</Link></p>
          </aside>
        )}
    </div></section>
  );
}
