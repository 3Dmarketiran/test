// Starter articles live in blog-static.json so the SEO build script (Node) and the app read the same data.
import posts from "./blog-static.json";
export interface BlogSection { heading: string; paragraphs: string[]; }
export interface BlogPost {
  slug: string; title: string; excerpt: string; date: string; readMinutes: number; sections: BlogSection[];
  modified?: string; image?: string | null;
}
export const BLOG_POSTS: BlogPost[] = posts as BlogPost[];
