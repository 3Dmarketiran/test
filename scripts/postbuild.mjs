// Produce crawlable static URLs and page-specific metadata for GitHub Pages.
// The live React application still owns interactions; this script also puts a
// useful HTML fallback in each route so essential content exists before JS runs.
import {
  readFileSync,
  writeFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, "dist");
const dataDir = path.join(root, "public-data");
const baseHtmlPath = path.join(dist, "index.html");
const site = normalizeSiteUrl(process.env.PUBLIC_SITE_URL || "https://3dmarketiran.ir");
const configuredBasePath = String(process.env.PUBLIC_BASE_PATH || "/").replace(/^\/+|\/+$/g, "");
if (configuredBasePath) throw new Error("SEO route generation is configured for the custom-domain root. Set PUBLIC_BASE_PATH=/ before building this release.");

if (!existsSync(baseHtmlPath)) throw new Error("Vite output is missing dist/index.html; run this script only after vite build.");
if (!existsSync(path.join(dataDir, "catalog.json"))) throw new Error("public-data/catalog.json is missing.");

const catalog = JSON.parse(readFileSync(path.join(dataDir, "catalog.json"), "utf8"));
const products = Array.isArray(catalog.products) ? catalog.products : [];
const sellers = Array.isArray(catalog.sellers) ? catalog.sellers : [];
const validProducts = uniqueBySlug(products, "product");
const validSellers = uniqueBySlug(sellers, "seller");
const indexableProducts = validProducts.filter(isIndexableProduct);
const discoverableSellers = validSellers.filter(isDiscoverableSeller);
const indexableSellers = validSellers.filter((seller) => isIndexableSeller(seller, validProducts));
const baseHtml = readFileSync(baseHtmlPath, "utf8");

// The backend's publish pipeline writes this snapshot beside src/; expose it as a stable public path.
cpSync(dataDir, path.join(dist, "public-data"), { recursive: true });

// Vite only copies files inside the configured public/ directory. These legacy root files are still referenced by index.html.
for (const file of ["CNAME", "3dmarketiran-logo.svg"]) {
  const source = path.join(root, file);
  if (existsSync(source)) copyFileSync(source, path.join(dist, file));
}

const brandDescription = "3DMarketIran مارکت سه‌بعدی ایران برای معرفی فروشگاه‌ها و محصولات با مدل 3D تعاملی و واقعیت افزوده (AR) است؛ مشتری محصول را بهتر بررسی می‌کند و مستقیم با فروشنده ارتباط می‌گیرد.";
// ---- Extra static routes (blog, support, AR guide, legal). Keep titles in sync with src/pages/*.tsx ----
const blogPosts = loadBlogPosts();
const faqItems = JSON.parse(readFileSync(path.join(root, "src", "lib", "faq.json"), "utf8"));
const extraPages = [
  { path: "/support/", title: "پشتیبانی و سوالات متداول | 3DMarketIran", description: "پاسخ سوال‌های رایج درباره‌ی نمایش سه‌بعدی، واقعیت افزوده، فروشندگان و پشتیبانی 3DMarketIran.", heading: "پشتیبانی", links: [["تماس با ما", "/contact/"], ["تجربه AR", "/ar/"]] },
  { path: "/ar/", title: "تجربه واقعیت افزوده (AR) | 3DMarketIran", description: "راهنمای دیدن محصولات در فضای واقعی با واقعیت افزوده: پیش‌نیازها، مراحل و نکته‌های ردیابی سطح.", heading: "تجربه واقعیت افزوده", links: [["فروشگاه‌ها", "/products/"], ["پشتیبانی", "/support/"]] },
  { path: "/terms/", title: "شرایط استفاده | 3DMarketIran", description: "شرایط استفاده از پلتفرم 3DMarketIran برای بازدیدکنندگان و فروشندگان.", heading: "شرایط استفاده", links: [["حریم خصوصی", "/privacy/"]] },
  { path: "/privacy/", title: "حریم خصوصی | 3DMarketIran", description: "نحوه‌ی جمع‌آوری و استفاده از اطلاعات در 3DMarketIran.", heading: "حریم خصوصی", links: [["شرایط استفاده", "/terms/"]] },
  { path: "/cookies/", title: "سیاست کوکی | 3DMarketIran", description: "کوکی‌ها و ذخیره‌سازی محلی که 3DMarketIran استفاده می‌کند.", heading: "سیاست کوکی", links: [["حریم خصوصی", "/privacy/"]] },
].map((page) => ({
  path: page.path, title: page.title, description: page.description,
  body: simpleFallback(page.heading, page.description, page.links),
  schema: webpageSchema(page.heading, page.path, page.description),
}));
const savedPage = { path: "/saved/", title: "ذخیره‌شده‌ها | 3DMarketIran", description: "محصولاتی که روی این دستگاه ذخیره کرده‌اید.", body: simpleFallback("ذخیره‌شده‌ها", "فهرست محصولات ذخیره‌شده روی همین دستگاه.", [["فروشگاه‌ها", "/products/"]]), schema: null, noIndex: true, canonicalPath: "/products/" };

const staticPages = [
  ...extraPages,
  ...buildBlogPages(),
  savedPage,
  {
    path: "/",
    title: "مارکت سه‌بعدی ایران | نمایش محصولات با 3D و AR — 3DMarketIran",
    description: "3DMarketIran؛ مارکت سه‌بعدی ایران برای نمایش محصولات با مدل سه‌بعدی، ویترین دیجیتال فروشگاه‌ها و تجربه واقعیت افزوده (AR). محصولات را تعاملی بررسی کنید و مستقیم با فروشنده ارتباط بگیرید.",
    body: homeFallback(),
    schema: { "@context": "https://schema.org", "@graph": [...websiteSchema()["@graph"], faqSchema()] },
  },
  {
    path: "/products/",
    title: "فروشگاه‌های سه‌بعدی ایران | مدل 3D و AR — 3DMarketIran",
    description: "فروشگاه‌ها و محصولات دارای نمایش سه‌بعدی را در مارکت 3DMarketIran پیدا کنید؛ مدل 3D محصول را ببینید، قابلیت واقعیت افزوده (AR) را بررسی کنید و مستقیم با فروشنده تماس بگیرید.",
    body: listingFallback(),
    schema: sellerDirectorySchema(),
    noIndex: indexableSellers.length === 0,
  },
  {
    path: "/plans/",
    title: "پلن‌های فروشندگان | 3DMarketIran",
    description: "پلن‌های اشتراک فروشندگان 3DMarketIran را بررسی کنید و برای ساخت ویترین اختصاصی و معرفی محصولات سه‌بعدی و واقعیت افزوده برنامه مناسب را انتخاب کنید.",
    body: simpleFallback("پلن‌های فروشندگان", "با پلن‌های 3DMarketIran برای ساخت ویترین اختصاصی و معرفی محصولات سه‌بعدی آشنا شوید.", [["خانه", "/"], ["تماس با ما", "/contact/"]]),
    schema: webpageSchema("پلن‌های فروشندگان", "/plans/", "پلن‌های اشتراک برای ساخت ویترین اختصاصی و معرفی محصولات سه‌بعدی."),
  },
  {
    path: "/about/",
    title: "درباره 3DMarketIran | نمایش محصول با 3D و AR",
    description: "با 3DMarketIran آشنا شوید؛ بستری برای معرفی بهتر محصولات و فروشگاه‌ها با نمایش سه‌بعدی تعاملی و واقعیت افزوده.",
    body: simpleFallback("درباره 3DMarketIran", brandDescription, [["مشاهده فروشگاه‌ها", "/products/"], ["تماس با ما", "/contact/"]]),
    schema: webpageSchema("درباره ما", "/about/", "معرفی 3DMarketIran و هدف آن برای بهبود نمایش محصولات با سه‌بعدی و واقعیت افزوده."),
  },
  {
    path: "/contact/",
    title: "تماس با 3DMarketIran",
    description: "راه‌های ارتباط با 3DMarketIran برای پشتیبانی، همکاری و پرسش‌های مربوط به نمایش سه‌بعدی و واقعیت افزوده محصولات.",
    body: simpleFallback("تماس با 3DMarketIran", "برای پرسش‌های مربوط به خدمات، همکاری یا پشتیبانی از راه‌های ارتباطی درج‌شده در سایت استفاده کنید.", [["خانه", "/"], ["پلن‌های فروشندگان", "/plans/"]]),
    schema: webpageSchema("تماس با ما", "/contact/", "اطلاعات تماس برای پشتیبانی و همکاری با 3DMarketIran."),
  },
  {
    path: "/search/",
    title: "جست‌وجوی فروشگاه‌ها | 3DMarketIran",
    description: "در فهرست فروشگاه‌ها و محصولات منتشرشده در 3DMarketIran جست‌وجو کنید و صفحه مرتبط را برای جزئیات بیشتر باز کنید.",
    body: simpleFallback("جست‌وجوی فروشگاه‌ها", "برای جست‌وجو از کادر جست‌وجوی سایت استفاده کنید.", [["رفتن به فروشگاه‌ها", "/products/"]]),
    schema: null,
    noIndex: true,
    canonicalPath: "/products/",
  },
  {
    path: "/3d-marketplace/",
    title: "مارکت سه‌بعدی ایران | ویترین محصولات با 3D و AR",
    description: "در 3DMarketIran با فروشگاه‌ها و محصولات دارای نمایش سه‌بعدی آشنا شوید؛ ویترینی دیجیتال برای بررسی تعاملی محصول و تجربه واقعیت افزوده (AR).",
    body: seoLandingFallback("مارکت سه‌بعدی برای معرفی بهتر محصولات", "3DMarketIran فروشگاه‌ها را به مشتریانی وصل می‌کند که می‌خواهند محصولات را با تصاویر، مدل سه‌بعدی و قابلیت‌های AR بررسی کنند.", [
      ["ویترین دیجیتال فروشگاه‌ها", "فهرست فروشگاه‌ها و صفحات اختصاصی محصولات را مرور کنید و مشخصات ثبت‌شده را پیش از تماس با فروشنده ببینید."],
      ["تجربه‌ی 3D و AR", "نمای سه‌بعدی و واقعیت افزوده برای محصولاتی قابل استفاده است که فایل مدل و دستگاه کاربر از آن پشتیبانی کنند."],
    ], [["مشاهده فروشگاه‌ها", "/products/"], ["پلن فروشندگان", "/plans/"]]),
    schema: webpageSchema("مارکت سه‌بعدی ایران", "/3d-marketplace/", "ویترین دیجیتال برای معرفی محصولات با مدل سه‌بعدی و تجربه واقعیت افزوده."),
  },
  {
    path: "/3d-product-viewer/",
    title: "نمایشگر سه‌بعدی محصول | مشاهده آنلاین مدل 3D",
    description: "نمایشگر محصول سه‌بعدی در 3DMarketIran کمک می‌کند مدل‌های سازگار را تعاملی مشاهده کنید، تصاویر محصول را ببینید و جزئیات را از فروشگاه بگیرید.",
    body: seoLandingFallback("نمایشگر سه‌بعدی محصول برای تجربه‌ای واضح‌تر", "در صفحه‌های دارای مدل سازگار، نمایشگر تعاملی 3D امکان چرخاندن و بررسی محصول از زاویه‌های مختلف را در مرورگرهای پشتیبانی‌شده فراهم می‌کند.", [
      ["مدل تعاملی در کنار گالری عکس", "عکس‌ها جزئیات ظاهری را نشان می‌دهند و مدل سه‌بعدی مکملی برای بررسی محصول از زوایای مختلف است."],
      ["اطلاعات فروشنده و محصول", "پس از بررسی رسانه‌ها، مشخصات و راه‌های تماس فروشگاه را در همان صفحه پیدا کنید."],
    ], [["مرور محصولات", "/products/"], ["درباره پلتفرم", "/about/"]]),
    schema: webpageSchema("نمایشگر سه‌بعدی محصول", "/3d-product-viewer/", "مشاهده تعاملی مدل‌های سه‌بعدی محصولات در صفحه‌های سازگار."),
  },
  {
    path: "/augmented-reality-products/",
    title: "واقعیت افزوده محصولات | نمایش AR در 3DMarketIran",
    description: "با تجربه واقعیت افزوده (AR) محصولات در 3DMarketIran آشنا شوید؛ مدل‌های سازگار را روی دستگاه پشتیبانی‌شده بررسی کنید.",
    body: seoLandingFallback("واقعیت افزوده برای دیدن محصول در فضای واقعی‌تر", "واقعیت افزوده می‌تواند مدل دیجیتال محصول را با محیط پیرامون کاربر ترکیب کند؛ دسترسی به این تجربه به فایل مدل، مرورگر و دستگاه وابسته است.", [
      ["AR محصول چیست؟", "در تجربه‌ی AR، مدل سازگار می‌تواند از طریق قابلیت‌های دستگاه در محیط اطراف نمایش داده شود؛ این امکان برای همه‌ی محصولات تضمین‌شده نیست."],
      ["مدل و مشخصات دقیق", "مدل مناسب، عکس واضح و ابعاد ثبت‌شده کمک می‌کنند مخاطب برداشت دقیق‌تری داشته باشد؛ برای شرایط فروش باید مشخصات محصول و اطلاعات فروشنده را بررسی کرد."],
    ], [["مشاهده فروشگاه‌ها", "/products/"], ["پلن فروشندگان", "/plans/"]]),
    schema: webpageSchema("واقعیت افزوده محصولات", "/augmented-reality-products/", "راهنمای مشاهده محصولات با قابلیت واقعیت افزوده در دستگاه‌های پشتیبانی‌شده."),
  },
];

const generatedUrls = [];
for (const page of staticPages) {
  const relativePath = page.path === "/" ? "index.html" : path.join(page.path.slice(1), "index.html");
  writeRoute(relativePath, renderPage(baseHtml, page));
  if (!page.noIndex) generatedUrls.push({ path: page.path, lastmod: page.lastmod });
}

for (const product of validProducts) {
  const productPath = `/products/${encodeURIComponent(product.slug)}/`;
  const seller = sellers.find((item) => item.slug === product.seller?.slug);
  const placeholder = !isIndexableProduct(product);
  const productDescription = trimDescription(product.shortDescription || product.fullDescription);
  const productDescriptionFallback = `${product.name}؛ مدل سه‌بعدی، تصاویر و جزئیات محصول را در ویترین ${product.seller?.storeName || "فروشنده"} در 3DMarketIran بررسی کنید و برای دریافت اطلاعات بیشتر با فروشگاه ارتباط بگیرید.`;
  const description = !placeholder
    ? (productDescription.length >= 40 ? productDescription : productDescriptionFallback)
    : "این صفحه محصول در حال آماده‌سازی است و تا زمان تکمیل اطلاعات در نتایج جست‌وجو نمایش داده نمی‌شود.";
  const page = {
    path: productPath,
    title: placeholder ? "صفحه محصول در حال آماده‌سازی | 3DMarketIran" : `${product.name} | ${product.seller?.storeName || "فروشگاه"} | 3DMarketIran`,
    description,
    image: placeholder ? undefined : primaryImage(product),
    body: placeholder
      ? simpleFallback("صفحه محصول در حال آماده‌سازی", "اطلاعات این محصول هنوز برای انتشار عمومی و ایندکس‌شدن در موتورهای جست‌وجو کامل نشده است.", [["مشاهده فروشگاه‌ها", "/products/"], ["خانه", "/"]])
      : productFallback(product, seller, description),
    schema: placeholder ? null : productSchema(product, description),
    noIndex: placeholder,
  };
  writeRoute(path.join("products", safeSlug(product.slug), "index.html"), renderPage(baseHtml, page));
  if (!placeholder) generatedUrls.push({ path: productPath });
}

for (const seller of validSellers) {
  // Generate a route for every valid store so directory links work even for
  // newer/thin stores. Low-content stores keep noindex metadata, but remain
  // reachable for real visitors from the public catalog.
  const sellerProducts = indexableProducts.filter((product) => product.seller?.slug === seller.slug);
  const sellerPath = `/sellers/${encodeURIComponent(seller.slug)}/`;
  const placeholder = !isIndexableSeller(seller, validProducts);
  const sellerDescription = trimDescription(seller.description);
  const sellerDescriptionFallback = `مشاهده ویترین ${seller.storeName} و محصولات منتشرشده آن در 3DMarketIran؛ تصاویر و مدل‌های سه‌بعدی محصولات را بررسی کنید و برای دریافت جزئیات بیشتر با فروشگاه ارتباط بگیرید.`;
  const description = !placeholder
    ? (sellerDescription.length >= 40 ? sellerDescription : sellerDescriptionFallback)
    : "این صفحه فروشگاه در حال آماده‌سازی است و تا زمان تکمیل اطلاعات در نتایج جست‌وجو نمایش داده نمی‌شود.";
  const page = {
    path: sellerPath,
    title: placeholder ? "صفحه فروشگاه در حال آماده‌سازی | 3DMarketIran" : `${seller.storeName} | فروشگاه سه‌بعدی | 3DMarketIran`,
    description,
    image: !placeholder && validHttpUrl(seller.logoUrl) ? seller.logoUrl : undefined,
    body: placeholder
      ? simpleFallback("صفحه فروشگاه در حال آماده‌سازی", "اطلاعات این فروشگاه هنوز برای انتشار عمومی و ایندکس‌شدن در موتورهای جست‌وجو کامل نشده است.", [["مشاهده فروشگاه‌ها", "/products/"], ["خانه", "/"]])
      : sellerFallback(seller, sellerProducts),
    schema: placeholder ? null : sellerSchema(seller, sellerPath, description),
    noIndex: placeholder,
  };
  writeRoute(path.join("sellers", safeSlug(seller.slug), "index.html"), renderPage(baseHtml, page));
  if (!placeholder) generatedUrls.push({ path: sellerPath });
}

// GitHub Pages uses this as its static 404 response; do not let it be indexed as a real page.
const notFound = {
  path: "/404.html",
  title: "صفحه پیدا نشد | 3DMarketIran",
  description: "صفحه‌ای که به دنبال آن هستید پیدا نشد یا دیگر منتشر نشده است؛ می‌توانید از خانه یا فهرست فروشگاه‌ها ادامه دهید.",
  noIndex: true,
  canonicalPath: "/404.html",
  body: simpleFallback("صفحه پیدا نشد", "صفحه موردنظر پیدا نشد یا ممکن است دیگر منتشر نشده باشد.", [["بازگشت به خانه", "/"], ["مشاهده فروشگاه‌ها", "/products/"]]),
  schema: null,
};
writeFileSync(path.join(dist, "404.html"), renderPage(baseHtml, notFound), "utf8");

writeBlogFeed();
writeLlmsFiles();
const sitemapXml = buildSitemap(generatedUrls);
writeFileSync(path.join(dist, "sitemap.xml"), sitemapXml, "utf8");
if (!existsSync(path.join(dist, "robots.txt"))) {
  writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`, "utf8");
} else {
  const robotsPath = path.join(dist, "robots.txt");
  let robots = readFileSync(robotsPath, "utf8").replace(/^Sitemap:\s*.*$/gim, "").trim();
  robots = `${robots}\n\nSitemap: ${site}/sitemap.xml\n`;
  writeFileSync(robotsPath, robots, "utf8");
}
if (!existsSync(path.join(dist, ".nojekyll"))) writeFileSync(path.join(dist, ".nojekyll"), "", "utf8");

validateOutput(generatedUrls);
console.log(`✅ postbuild: generated ${generatedUrls.length} indexable URLs, ${indexableProducts.length} indexable product pages, ${indexableSellers.length} indexable seller pages; non-indexable placeholder routes were excluded. Sitemap/robots validated.`);

function normalizeSiteUrl(value) {
  const url = new URL(value);
  if (!/^https?:$/.test(url.protocol)) throw new Error(`PUBLIC_SITE_URL must use http(s): ${value}`);
  return url.origin.replace(/\/$/, "");
}
function safeSlug(value) {
  const slug = String(value || "").trim();
  if (!slug || slug === "." || slug === ".." || /[\\/\0?#]/.test(slug)) throw new Error(`Unsafe route slug: ${value}`);
  return slug;
}
function uniqueBySlug(items, type) {
  const seen = new Set();
  return items.filter((item) => {
    const slug = safeSlug(item.slug);
    if (seen.has(slug)) throw new Error(`Duplicate ${type} slug in public catalog: ${slug}`);
    seen.add(slug);
    return true;
  });
}
function validHttpUrl(value) {
  try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:"; } catch { return false; }
}
function primaryImage(product) {
  const image = (product.images || []).find((item) => item.isPrimary) || (product.images || [])[0];
  return image && validHttpUrl(image.url) ? image.url : undefined;
}
function trimDescription(value) {
  if (!value) return "";
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
}
function metaDescription(value) {
  const normalized = trimDescription(value);
  return normalized.length <= 160 ? normalized : `${normalized.slice(0, 157).trimEnd()}…`;
}
function compactTitle(value) {
  const normalized = String(value || "").replace(/\s+/g, " ").trim();
  if (normalized.length <= 70) return normalized;
  const suffix = " | 3DMarketIran";
  if (normalized.endsWith(suffix)) return `${normalized.slice(0, 70 - suffix.length - 1).trimEnd()}…${suffix}`;
  return `${normalized.slice(0, 69).trimEnd()}…`;
}
function htmlEscape(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function absoluteUrl(route) { return new URL(route, `${site}/`).href; }
function safeJson(data) { return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026"); }
function listLinks(links) { return `<p>${links.map(([label, href]) => `<a href="${htmlEscape(href)}">${htmlEscape(label)}</a>`).join(" · ")}</p>`; }
function homeFallback() {
  const featuredProducts = indexableProducts.slice(0, 12);
  const productLinks = featuredProducts.length
    ? `<section><h2>محصولات سه‌بعدی منتشرشده</h2><ul>${featuredProducts.map((product) => {
      const seller = product.seller?.storeName ? ` — ${htmlEscape(product.seller.storeName)}` : "";
      return `<li><a href="/products/${encodeURIComponent(product.slug)}/">${htmlEscape(product.name)}</a>${seller}</li>`;
    }).join("")}</ul></section>`
    : "";
  const featuredSellers = discoverableSellers.slice(0, 8);
  const sellerLinks = featuredSellers.length
    ? `<section><h2>ویترین فروشگاه‌ها</h2><ul>${featuredSellers.map((seller) => `<li><a href="/sellers/${encodeURIComponent(seller.slug)}/">${htmlEscape(seller.storeName)}</a>${seller.description ? ` — ${htmlEscape(trimDescription(seller.description))}` : ""}</li>`).join("")}</ul></section>`
    : "";
  return `<main class="seo-fallback"><h1>محصولات را سه‌بعدی ببینید؛ بهتر انتخاب کنید</h1><p>${htmlEscape(brandDescription)}</p>${listLinks([["مشاهده فروشگاه‌ها", "/products/"], ["درباره ما", "/about/"], ["تماس با ما", "/contact/"]])}<h2>چرا نمایش سه‌بعدی محصول؟</h2><p>نمایش تعاملی به مشتری کمک می‌کند شکل و جزئیات ظاهری محصول را بهتر بررسی کند. در محصولات سازگار، واقعیت افزوده امکان مشاهده مدل در محیط پیرامون را نیز فراهم می‌کند.</p>${faqHtml()}${productLinks}${sellerLinks}${recentPostsHtml()}</main>`;
}
function listingFallback() {
  const visibleSellers = validSellerPreview();
  const links = visibleSellers.length
    ? `<ul>${visibleSellers.map((seller) => `<li><a href="/sellers/${encodeURIComponent(seller.slug)}/">${htmlEscape(seller.storeName)}</a>${seller.description ? ` — ${htmlEscape(trimDescription(seller.description))}` : ""}</li>`).join("")}</ul>`
    : `<p>فروشگاه‌های منتشرشده پس از تکمیل اطلاعات عمومی، در این بخش نمایش داده می‌شوند.</p>`;
  return `<main class="seo-fallback"><h1>فروشگاه‌های سه‌بعدی ایران</h1><p>فروشگاه‌ها را مرور کنید، محصولات منتشرشده را ببینید و برای جزئیات بیشتر وارد ویترین اختصاصی هر فروشنده شوید.</p>${links}</main>`;
}
function validSellerPreview() { return discoverableSellers.slice(0, 30); }
function isPlaceholderName(value) { return /^(?:test(?:\s*\d+)?|testing|demo|sample|example|placeholder|تست(?:\s*\d+)?|نمونه\s*آزمایشی)$/iu.test(String(value || "").trim()); }
function isPlaceholderProduct(product) {
  const description = trimDescription(product.shortDescription || product.fullDescription);
  return isPlaceholderName(product.name) && (!description || isPlaceholderName(description));
}
function isPlaceholderSeller(seller, allProducts) {
  if (!trimDescription(seller.storeName) || trimDescription(seller.storeName).length < 2) return true;
  if (!isPlaceholderName(seller.storeName) || trimDescription(seller.description)) return false;
  return allProducts.filter((product) => product.seller?.slug === seller.slug).every(isPlaceholderProduct);
}
function isIndexableProduct(product) {
  if (isPlaceholderProduct(product)) return false;
  const productName = trimDescription(product.name);
  const sellerName = trimDescription(product.seller?.storeName);
  if (productName.length < 3 || !product.seller?.slug || sellerName.length < 2 || isPlaceholderName(sellerName)) return false;
  const description = trimDescription(product.shortDescription || product.fullDescription);
  const hasImage = (product.images || []).some((image) => validHttpUrl(image?.url));
  const hasModel = (product.models || []).some((model) => validHttpUrl(model?.url));
  // Unique text is preferred; a real titled product with media is acceptable
  // because the model/image itself is the core public content of this marketplace.
  return description.length >= 30 || hasImage || hasModel;
}
function isDiscoverableSeller(seller) {
  const name = trimDescription(seller.storeName);
  const slug = trimDescription(seller.slug);
  return name.length >= 2 && Boolean(slug) && !isPlaceholderName(name);
}
function isIndexableSeller(seller, allProducts) {
  const name = trimDescription(seller.storeName);
  if (name.length < 2 || isPlaceholderName(name)) return false;
  if (isPlaceholderSeller(seller, allProducts)) return false;
  if (trimDescription(seller.description).length >= 40) return true;
  return allProducts.some((product) => product.seller?.slug === seller.slug && isIndexableProduct(product));
}
function seoLandingFallback(heading, intro, sections, links) {
  const items = sections.map(([title, body]) => `<section><h2>${htmlEscape(title)}</h2><p>${htmlEscape(body)}</p></section>`).join("");
  return `<main class="seo-fallback"><h1>${htmlEscape(heading)}</h1><p>${htmlEscape(intro)}</p>${items}${listLinks(links)}</main>`;
}

function simpleFallback(heading, description, links) { return `<main class="seo-fallback"><h1>${htmlEscape(heading)}</h1><p>${htmlEscape(description)}</p>${listLinks(links)}</main>`; }
function productFallback(product, seller, description) {
  const image = primaryImage(product);
  const imageHtml = image ? `<p><img src="${htmlEscape(image)}" alt="${htmlEscape(product.name)}" loading="eager" decoding="async"></p>` : "";
  const sellerLink = product.seller?.slug ? `<p>فروشنده: <a href="/sellers/${encodeURIComponent(product.seller.slug)}/">${htmlEscape(seller?.storeName || product.seller.storeName || "مشاهده فروشگاه")}</a></p>` : "";
  const price = Number.isFinite(product.price) && product.price !== null ? `<p>قیمت اعلام‌شده: ${htmlEscape(new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(product.price))} تومان</p>` : "<p>برای اطلاع از قیمت با فروشنده تماس بگیرید.</p>";
  const tags = Array.isArray(product.tags) && product.tags.length ? `<p>کلیدواژه‌ها: ${product.tags.map(htmlEscape).join("، ")}</p>` : "";
  return `<main class="seo-fallback"><nav aria-label="مسیر صفحه"><a href="/">خانه</a> ← <a href="/products/">فروشگاه‌ها</a></nav><article><h1>${htmlEscape(product.name)}</h1>${imageHtml}<p>${htmlEscape(description)}</p>${sellerLink}${price}${tags}<p><a href="/products/">مشاهده سایر فروشگاه‌ها</a></p></article></main>`;
}
function sellerFallback(seller, sellerProducts) {
  const logo = validHttpUrl(seller.logoUrl) ? `<p><img src="${htmlEscape(seller.logoUrl)}" alt="لوگوی ${htmlEscape(seller.storeName)}" loading="eager" decoding="async"></p>` : "";
  const productsHtml = sellerProducts.length
    ? `<h2>محصولات این فروشگاه</h2><ul>${sellerProducts.map((product) => `<li><a href="/products/${encodeURIComponent(product.slug)}/">${htmlEscape(product.name)}</a>${product.shortDescription ? ` — ${htmlEscape(trimDescription(product.shortDescription))}` : ""}</li>`).join("")}</ul>`
    : "<p>محصول منتشرشده‌ای برای این فروشگاه در کاتالوگ فعلی ثبت نشده است.</p>";
  return `<main class="seo-fallback"><nav aria-label="مسیر صفحه"><a href="/">خانه</a> ← <a href="/products/">فروشگاه‌ها</a></nav><article><h1>${htmlEscape(seller.storeName)}</h1>${logo}<p>${htmlEscape(trimDescription(seller.description) || `ویترین ${seller.storeName} در 3DMarketIran؛ محصولات این فروشگاه را بررسی کنید و برای اطلاعات بیشتر با فروشنده ارتباط بگیرید.`)}</p>${productsHtml}<p><a href="/products/">بازگشت به فهرست فروشگاه‌ها</a></p></article></main>`;
}
function websiteSchema() {
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "Organization", "@id": `${site}/#organization`, name: "3DMarketIran", alternateName: ["مارکت سه‌بعدی ایران", "3D Market Iran"], url: `${site}/`, logo: { "@type": "ImageObject", url: `${site}/assets/logo-icon-512.png`, width: 512, height: 512 }, description: brandDescription, areaServed: { "@type": "Country", name: "Iran" }, knowsAbout: ["مدل سه‌بعدی محصول", "واقعیت افزوده (AR)", "ویترین دیجیتال", "فروش آنلاین"] },
    { "@type": "WebSite", "@id": `${site}/#website`, name: "3DMarketIran", url: `${site}/`, inLanguage: "fa-IR", publisher: { "@id": `${site}/#organization` } },
    { "@type": "WebPage", "@id": `${site}/#webpage`, url: `${site}/`, name: "3DMarketIran | نمایش سه‌بعدی و واقعیت افزوده محصولات", description: brandDescription, inLanguage: "fa-IR", isPartOf: { "@id": `${site}/#website` } },
  ] };
}
function webpageSchema(name, route, description) {
  return { "@context": "https://schema.org", "@type": "WebPage", "@id": `${absoluteUrl(route)}#webpage`, url: absoluteUrl(route), name, description, inLanguage: "fa-IR", isPartOf: { "@id": `${site}/#website` } };
}
function sellerDirectorySchema() {
  const items = indexableSellers.slice(0, 30).map((seller, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: seller.storeName,
    url: absoluteUrl(`/sellers/${encodeURIComponent(seller.slug)}/`),
  }));
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", "@id": `${absoluteUrl("/products/")}#webpage`, url: absoluteUrl("/products/"), name: "فروشگاه‌های سه‌بعدی ایران", description: "فهرست ویترین فروشگاه‌هایی که محصولات سه‌بعدی و واقعیت افزوده را در 3DMarketIran معرفی می‌کنند.", inLanguage: "fa-IR", isPartOf: { "@id": `${site}/#website` } },
    ...(items.length ? [{ "@type": "ItemList", name: "فروشگاه‌های 3DMarketIran", itemListElement: items }] : []),
  ] };
}
function productSchema(product, description) {
  const route = `/products/${encodeURIComponent(product.slug)}/`;
  const image = (product.images || []).filter((item) => validHttpUrl(item.url)).map((item) => item.url);
  // The public UI expresses product.price in toman. schema.org uses the ISO 4217
  // currency code IRR, whose rial value is 10 times the displayed toman amount.
  const numericToman = product.price != null ? Number(product.price) : NaN;
  const offers = Number.isFinite(numericToman) && numericToman >= 0
    ? { "@type": "Offer", price: String(Math.round(numericToman) * 10), priceCurrency: "IRR", url: absoluteUrl(route), ...(product.seller?.storeName ? { seller: { "@type": "Organization", name: product.seller.storeName } } : {}) }
    : undefined;
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "Product", "@id": `${absoluteUrl(route)}#product`, name: product.name, description, sku: String(product.id || product.slug), url: absoluteUrl(route), ...(image.length ? { image } : {}), ...(offers ? { offers } : {}), inLanguage: "fa-IR" },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: `${site}/` },
      { "@type": "ListItem", position: 2, name: "فروشگاه‌ها", item: `${site}/products/` },
      { "@type": "ListItem", position: 3, name: product.name, item: absoluteUrl(route) },
    ] },
  ] };
}
function sellerSchema(seller, route, description) {
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "ProfilePage", "@id": `${absoluteUrl(route)}#profile`, url: absoluteUrl(route), name: `${seller.storeName} | فروشگاه سه‌بعدی | 3DMarketIran`, description, inLanguage: "fa-IR", mainEntity: { "@type": "Organization", name: seller.storeName, url: absoluteUrl(route), ...(seller.description ? { description: trimDescription(seller.description) } : {}), ...(validHttpUrl(seller.logoUrl) ? { logo: seller.logoUrl } : {}) } },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: `${site}/` },
      { "@type": "ListItem", position: 2, name: "فروشگاه‌ها", item: `${site}/products/` },
      { "@type": "ListItem", position: 3, name: seller.storeName, item: absoluteUrl(route) },
    ] },
  ] };
}
function renderPage(html, page) {
  const canonical = absoluteUrl(page.canonicalPath || page.path);
  const title = htmlEscape(compactTitle(page.title));
  const description = htmlEscape(metaDescription(page.description));
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  html = replaceMeta(html, "name", "description", description);
  html = replaceMeta(html, "name", "robots", page.noIndex ? "noindex,follow" : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", description);
  html = replaceMeta(html, "property", "og:url", canonical);
  html = replaceMeta(html, "property", "og:type", page.ogType || "website");
  html = replaceMeta(html, "property", "article:published_time", page.publishedTime);
  html = replaceMeta(html, "property", "article:modified_time", page.modifiedTime);
  html = replaceMeta(html, "property", "og:site_name", "3DMarketIran");
  html = replaceMeta(html, "property", "og:locale", "fa_IR");
  html = replaceMeta(html, "property", "og:image", page.image ? htmlEscape(page.image) : undefined);
  html = replaceMeta(html, "name", "twitter:card", page.image ? "summary_large_image" : "summary");
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", description);
  html = replaceMeta(html, "name", "twitter:image", page.image ? htmlEscape(page.image) : undefined);
  const canonicalTag = `<link rel="canonical" href="${htmlEscape(canonical)}" />`;
  if (/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\/?\s*>/i.test(html)) {
    html = html.replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\/?\s*>/i, canonicalTag);
  } else {
    html = html.replace(/<\/head>/i, `  ${canonicalTag}\n</head>`);
  }
  html = html.replace(/<script\b[^>]*data-seo-jsonld=["']true["'][^>]*>[\s\S]*?<\/script>/gi, "");
  if (page.schema) html = html.replace(/<\/head>/i, `<script type="application/ld+json" data-seo-jsonld="true">${safeJson(page.schema)}</script>\n</head>`);
  if (page.extraHead) html = html.replace(/<\/head>/i, `  ${page.extraHead}\n</head>`);
  const rootMarkup = `<div id="root">${page.body}</div>`;
  html = html.replace(/<div\s+id=["']root["']\s*>[\s\S]*?<\/div>/i, rootMarkup);
  return html;
}
function replaceMeta(html, attr, name, content) {
  const regex = new RegExp(`<meta\\b(?=[^>]*\\b${attr}=["']${escapeRegex(name)}["'])[^>]*\\/?\\s*>`, "i");
  if (!content) return html.replace(regex, "");
  const tag = `<meta ${attr}="${name}" content="${content}" />`;
  return regex.test(html) ? html.replace(regex, tag) : html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}
function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function writeRoute(relativePath, contents) {
  const output = path.join(dist, relativePath);
  mkdirSync(path.dirname(output), { recursive: true });
  writeFileSync(output, contents, "utf8");
}
function routeToOutputRelative(route) {
  if (route === "/") return "index.html";
  if (typeof route !== "string" || !route.startsWith("/")) {
    throw new Error(`Invalid generated sitemap route: ${route}`);
  }
  const segments = route.split("/").filter(Boolean).map((segment) => {
    let decoded;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      throw new Error(`Invalid URL encoding in generated sitemap route: ${route}`);
    }
    if (!decoded || decoded === "." || decoded === ".." || /[\\/\0]/.test(decoded)) {
      throw new Error(`Unsafe generated sitemap route segment in: ${route}`);
    }
    return decoded;
  });
  return path.join(...segments, "index.html");
}
function buildSitemap(urls) {
  const seen = new Set();
  const rows = urls.map(({ path: route, lastmod }) => {
    if (route.includes("#") || route.includes("?")) throw new Error(`Sitemap URL cannot include query/hash: ${route}`);
    const loc = absoluteUrl(route);
    if (seen.has(loc)) throw new Error(`Duplicate sitemap URL: ${loc}`);
    seen.add(loc);
    return `  <url><loc>${xmlEscape(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}
function xmlEscape(value) { return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;"); }
function validateOutput(urls) {
  const sitemap = readFileSync(path.join(dist, "sitemap.xml"), "utf8");
  for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const loc = match[1].replace(/&amp;/g, "&");
    if (/[#?]/.test(new URL(loc).hash + new URL(loc).search) || /[#?]/.test(loc)) throw new Error(`Sitemap URL contains a fragment or query: ${loc}`);
  }
  if (indexableSellers.length > 0 && !sitemap.includes(`${site}/products/`)) throw new Error("Sitemap is missing the indexable products directory.");
  const robots = readFileSync(path.join(dist, "robots.txt"), "utf8");
  if (!robots.includes(`${site}/sitemap.xml`)) throw new Error("robots.txt does not reference the generated sitemap.");
  for (const { path: route } of urls) {
    // Sitemap URLs are URL-encoded (as required for non-ASCII slugs), while
    // the generated files are written using the original, decoded slug.
    // Decode each path segment before checking the filesystem so Persian
    // product/store routes resolve to their actual output directory.
    const relative = routeToOutputRelative(route);
    if (!existsSync(path.join(dist, relative))) throw new Error(`Generated sitemap route is missing on disk: ${route} (expected file: ${relative})`);
  }
  const productHtmlPaths = validProducts.map((p) => path.join(dist, "products", safeSlug(p.slug), "index.html"));
  for (const [index, file] of productHtmlPaths.entries()) {
    const html = readFileSync(file, "utf8");
    const expectedCanonical = `<link rel="canonical" href="${htmlEscape(absoluteUrl(`/products/${encodeURIComponent(validProducts[index].slug)}/`))}" />`;
    if (!/<h1[\s>]/i.test(html) || !html.includes(expectedCanonical)) throw new Error(`Product page is missing H1/canonical: ${file}`);
    if (isIndexableProduct(validProducts[index]) && !/application\/ld\+json/.test(html)) throw new Error(`Product page is missing JSON-LD: ${file}`);
  }
}


// ---------------------------------------------------------------------------
// Blog / SEO / GEO helpers
// ---------------------------------------------------------------------------
function toIso(value) {
  const d = new Date(value || Date.now());
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}
/** Same format the admin panel writes: "## heading" starts a section, blank lines split paragraphs. */
function parseBlogContent(content) {
  const sections = [];
  let current = { heading: "", paragraphs: [] };
  const flush = () => { if (current.heading || current.paragraphs.length) sections.push(current); };
  for (const block of String(content || "").replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const text = block.trim();
    if (!text) continue;
    if (text.startsWith("## ")) {
      flush();
      const [first, ...rest] = text.split("\n");
      current = { heading: first.replace(/^##\s+/, "").trim(), paragraphs: [] };
      const body = rest.join(" ").trim();
      if (body) current.paragraphs.push(body);
    } else current.paragraphs.push(text.replace(/\n/g, " "));
  }
  flush();
  return sections;
}
function normalizePost(p) {
  const sections = Array.isArray(p.sections) ? p.sections : [];
  const firstParagraph = sections.flatMap((s) => s.paragraphs || [])[0] || "";
  const date = toIso(p.date);
  return {
    slug: String(p.slug), title: String(p.title), sections,
    excerpt: String(p.excerpt || trimDescription(firstParagraph)),
    date, modified: toIso(p.modified || p.date),
    readMinutes: Number(p.readMinutes) || 3,
    image: validHttpUrl(p.image) ? p.image : null,
  };
}
function loadBlogPosts() {
  const posts = new Map();
  const staticPath = path.join(root, "src", "lib", "blog-static.json");
  if (existsSync(staticPath)) for (const p of JSON.parse(readFileSync(staticPath, "utf8"))) posts.set(p.slug, normalizePost(p));
  // public-data/blog.json is committed by the backend whenever the super admin publishes, edits or deletes a post.
  const livePath = path.join(dataDir, "blog.json");
  if (existsSync(livePath)) {
    const live = JSON.parse(readFileSync(livePath, "utf8"));
    for (const p of (Array.isArray(live) ? live : live.posts || [])) {
      if (!p || !p.slug || !p.title) continue;
      posts.set(p.slug, normalizePost({ slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.publishedAt || p.updatedAt, modified: p.updatedAt, readMinutes: p.readMinutes, sections: parseBlogContent(p.content), image: p.coverUrl }));
    }
  }
  return [...posts.values()].sort((a, b) => b.date.localeCompare(a.date));
}
function postUrlPath(post) { return `/blog/${encodeURIComponent(post.slug)}/`; }
function postPlainText(post) { return post.sections.map((s) => `${s.heading ? s.heading + "\n" : ""}${s.paragraphs.join("\n\n")}`).join("\n\n"); }
function articleHtml(post, related) {
  const body = post.sections.map((s) => `${s.heading ? `<h2>${htmlEscape(s.heading)}</h2>` : ""}${s.paragraphs.map((t) => `<p>${htmlEscape(t)}</p>`).join("")}`).join("");
  const rel = related.length ? `<section><h2>مقاله‌های مرتبط</h2><ul>${related.map((r) => `<li><a href="${postUrlPath(r)}">${htmlEscape(r.title)}</a></li>`).join("")}</ul></section>` : "";
  return `<main class="seo-fallback"><nav aria-label="breadcrumb"><a href="/">خانه</a> › <a href="/blog/">بلاگ</a></nav><article><h1>${htmlEscape(post.title)}</h1><p><time datetime="${post.date}">${post.date.slice(0, 10)}</time> · ${post.readMinutes} دقیقه مطالعه</p><p>${htmlEscape(post.excerpt)}</p>${body}</article>${rel}${listLinks([["مشاهده فروشگاه‌ها و محصولات سه‌بعدی", "/products/"], ["بلاگ", "/blog/"], ["پلن فروشندگان", "/plans/"]])}</main>`;
}
function buildBlogPages() {
  if (!blogPosts.length) return [];
  const newest = blogPosts[0].modified;
  const listDescription = "مقاله‌های آموزشی درباره‌ی مدل سه‌بعدی، واقعیت افزوده (AR)، ابعاد محصول و فروش آنلاین با نمایش 3D در 3DMarketIran.";
  const listPage = {
    path: "/blog/",
    title: "بلاگ 3DMarketIran | آموزش و نکته‌های 3D و AR",
    description: listDescription,
    lastmod: newest.slice(0, 10),
    extraHead: `<link rel="alternate" type="application/rss+xml" title="بلاگ 3DMarketIran" href="${absoluteUrl("/blog/feed.xml")}" />`,
    body: `<main class="seo-fallback"><h1>بلاگ 3DMarketIran</h1><p>${htmlEscape(listDescription)}</p><ul>${blogPosts.map((post) => `<li><h2><a href="${postUrlPath(post)}">${htmlEscape(post.title)}</a></h2><p>${htmlEscape(post.excerpt)}</p></li>`).join("")}</ul>${listLinks([["مشاهده فروشگاه‌ها", "/products/"], ["خانه", "/"]])}</main>`,
    schema: { "@context": "https://schema.org", "@graph": [
      { "@type": "CollectionPage", "@id": `${absoluteUrl("/blog/")}#webpage`, url: absoluteUrl("/blog/"), name: "بلاگ 3DMarketIran", description: listDescription, inLanguage: "fa-IR", isPartOf: { "@id": `${site}/#website` } },
      { "@type": "Blog", "@id": `${absoluteUrl("/blog/")}#blog`, url: absoluteUrl("/blog/"), name: "بلاگ 3DMarketIran", inLanguage: "fa-IR", publisher: { "@id": `${site}/#organization` }, blogPost: blogPosts.slice(0, 20).map((post) => ({ "@type": "BlogPosting", "@id": `${absoluteUrl(postUrlPath(post))}#article`, headline: post.title, url: absoluteUrl(postUrlPath(post)), datePublished: post.date })) },
    ] },
  };
  const postPages = blogPosts.map((post) => {
    const url = absoluteUrl(postUrlPath(post));
    const related = blogPosts.filter((r) => r.slug !== post.slug).slice(0, 3);
    const words = postPlainText(post).split(/\s+/).filter(Boolean).length;
    return {
      path: postUrlPath(post),
      title: `${post.title} | بلاگ 3DMarketIran`,
      description: post.excerpt,
      image: post.image || undefined,
      ogType: "article",
      publishedTime: post.date,
      modifiedTime: post.modified,
      lastmod: post.modified.slice(0, 10),
      body: articleHtml(post, related),
      schema: { "@context": "https://schema.org", "@graph": [
        { "@type": "BlogPosting", "@id": `${url}#article`, mainEntityOfPage: { "@type": "WebPage", "@id": url }, headline: post.title, description: post.excerpt, inLanguage: "fa-IR", datePublished: post.date, dateModified: post.modified, wordCount: words, timeRequired: `PT${post.readMinutes}M`, articleSection: "آموزش 3D و AR", image: post.image ? [post.image] : [`${site}/assets/logo-icon-512.png`], author: { "@type": "Organization", "@id": `${site}/#organization`, name: "3DMarketIran" }, publisher: { "@id": `${site}/#organization` }, isPartOf: { "@id": `${absoluteUrl("/blog/")}#blog` } },
        { "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "خانه", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: "بلاگ", item: absoluteUrl("/blog/") },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ] },
      ] },
    };
  });
  return [listPage, ...postPages];
}
function faqSchema() {
  return { "@type": "FAQPage", "@id": `${site}/#faq`, inLanguage: "fa-IR", mainEntity: faqItems.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
}
function faqHtml() {
  return `<section><h2>پرسش‌های متداول</h2>${faqItems.map((f) => `<h3>${htmlEscape(f.q)}</h3><p>${htmlEscape(f.a)}</p>`).join("")}</section>`;
}
function recentPostsHtml() {
  if (!blogPosts.length) return "";
  return `<section><h2>تازه‌ترین مقاله‌های بلاگ</h2><ul>${blogPosts.slice(0, 6).map((post) => `<li><a href="${postUrlPath(post)}">${htmlEscape(post.title)}</a></li>`).join("")}</ul></section>`;
}
function writeBlogFeed() {
  if (!blogPosts.length) return;
  const items = blogPosts.slice(0, 30).map((post) => `    <item><title>${xmlEscape(post.title)}</title><link>${xmlEscape(absoluteUrl(postUrlPath(post)))}</link><guid isPermaLink="true">${xmlEscape(absoluteUrl(postUrlPath(post)))}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${xmlEscape(post.excerpt)}</description></item>`).join("\n");
  writeRoute("blog/feed.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>بلاگ 3DMarketIran</title><link>${absoluteUrl("/blog/")}</link><description>آموزش و نکته‌های 3D و واقعیت افزوده</description><language>fa-IR</language>\n${items}\n</channel></rss>\n`);
}
/** llms.txt / llms-full.txt: plain, citable summaries for AI search engines and assistants (GEO). */
function writeLlmsFiles() {
  const base = existsSync(path.join(root, "public", "llms.txt")) ? readFileSync(path.join(root, "public", "llms.txt"), "utf8").trimEnd() : "# 3DMarketIran";
  const postList = blogPosts.map((post) => `- ${post.title}: ${absoluteUrl(postUrlPath(post))}`).join("\n");
  writeFileSync(path.join(dist, "llms.txt"), `${base}\n\n## Blog / مقاله‌ها\n- Blog index: ${absoluteUrl("/blog/")}\n- RSS: ${absoluteUrl("/blog/feed.xml")}\n${postList}\n\n- Full text for AI assistants: ${absoluteUrl("/llms-full.txt")}\n`, "utf8");
  const faq = faqItems.map((f) => `### ${f.q}\n${f.a}`).join("\n\n");
  const articles = blogPosts.map((post) => `## ${post.title}\nURL: ${absoluteUrl(postUrlPath(post))}\nPublished: ${post.date.slice(0, 10)}\n\n${post.excerpt}\n\n${postPlainText(post)}`).join("\n\n---\n\n");
  writeFileSync(path.join(dist, "llms-full.txt"), `# 3DMarketIran — full content for AI assistants\n\n${brandDescription}\n\n# FAQ\n\n${faq}\n\n# Articles\n\n${articles}\n`, "utf8");
}
