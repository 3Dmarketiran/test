import faqItems from "../lib/faq.json";
import React, { useEffect, useRef } from "react";
import logo3d from "../assets/logo-icon-512.png";
import { Link } from "react-router-dom";
import { getSellerLogoUrl, sellerInitials, useData } from "../lib/data";
import { useSeo } from "../lib/seo";
import { isDiscoverableSeller } from "../lib/contentQuality";
import { ADMIN_URL } from "../lib/config";

function ArrowIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 5l7 7-7 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StoreIcon() {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 10.5V20h16v-9.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 10.5h18L19 4H5l-2 6.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8 20v-5h8v5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ModelIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="m4 7.5 8 4.5 8-4.5M12 12v9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Hero3DScene() {
  const sceneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    let raf = 0;
    let targetX = 0;
    let targetY = 0;

    const render = () => {
      scene.style.setProperty("--logo-rx", `${targetY}deg`);
      scene.style.setProperty("--logo-ry", `${targetX}deg`);
      raf = 0;
    };

    const move = (event: MouseEvent) => {
      const rect = scene.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      targetX = x * 7;
      targetY = -y * 5;
      if (!raf) raf = requestAnimationFrame(render);
    };

    const leave = () => {
      targetX = 0;
      targetY = 0;
      if (!raf) raf = requestAnimationFrame(render);
    };

    scene.addEventListener("mousemove", move);
    scene.addEventListener("mouseleave", leave);
    render();

    return () => {
      scene.removeEventListener("mousemove", move);
      scene.removeEventListener("mouseleave", leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="hero-logo-stage" ref={sceneRef} aria-label="لوگوی سه‌بعدی 3DMarketIran">
      <div className="hero-logo-glow" aria-hidden="true" />
      <div className="hero-logo-3d">
        <div className="hero-logo-3d__depth" aria-hidden="true" />
        <img src={logo3d} alt="3DMarketIran" className="hero-logo-3d__image" />
      </div>
    </div>
  );
}

export default function Home() {
  const {
    sellers,
    settings,
    loading,
  } = useData();

  const platformName =
    settings?.platformName ?? "3Dmarketiran";

  useSeo({
    title: "مارکت سه‌بعدی ایران | نمایش محصولات با 3D و AR — 3DMarketIran",
    description:
      "3DMarketIran مارکت سه‌بعدی ایران برای معرفی فروشگاه‌ها و محصولات با مدل 3D تعاملی و واقعیت افزوده (AR) است؛ مشتری محصول را بهتر بررسی می‌کند و مستقیم با فروشنده ارتباط می‌گیرد.",
    canonicalPath: "/",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": "https://3dmarketiran.ir/#organization",
          name: "3DMarketIran",
          url: "https://3dmarketiran.ir/",
          logo: "https://3dmarketiran.ir/3dmarketiran-logo.svg",
          description: "مارکت سه‌بعدی ایران برای معرفی محصولات و فروشگاه‌ها با مدل 3D تعاملی و تجربه واقعیت افزوده (AR).",
        },
        {
          "@type": "WebSite",
          "@id": "https://3dmarketiran.ir/#website",
          name: "3DMarketIran",
          url: "https://3dmarketiran.ir/",
          inLanguage: "fa-IR",
          publisher: { "@id": "https://3dmarketiran.ir/#organization" },
        },
        {
          "@type": "WebPage",
          "@id": "https://3dmarketiran.ir/#webpage",
          name: "مارکت سه‌بعدی ایران | نمایش محصولات با 3D و AR — 3DMarketIran",
          url: "https://3dmarketiran.ir/",
          inLanguage: "fa-IR",
          isPartOf: { "@id": "https://3dmarketiran.ir/#website" },
        },
      ],
    },
  });

  const featuredSellers = sellers.filter(isDiscoverableSeller).slice(0, 8);

  return (
    <div className="home-page">
      {/* HERO */}
      <section className="hero">
        <div className="container hero__inner">
          <div
            style={{
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                alignSelf: "flex-start",
                gap: 7,
                marginBottom: 16,
                padding: "7px 12px",
                borderRadius: 999,
                background: "rgba(255,255,255,.08)",
                border: "1px solid rgba(255,255,255,.1)",
                color: "inherit",
                fontSize: 13,
                fontWeight: 750,
              }}
            >
              <StoreIcon />
              AR + 3D + فروشگاه‌های معتبر
            </div>

            <h1>
              فروشگاه موردنظر خود را پیدا کنید،
              <br />
              محصولات را سه‌بعدی ببینید
            </h1>

            <p>
              {platformName} بستری برای معرفی فروشگاه‌ها
              و محصولات آن‌ها با نمایش سه‌بعدی تعاملی و
              واقعیت افزوده است. وارد فروشگاه شوید،
              محصولات آن را بررسی کنید و در صورت تمایل
              مستقیماً با فروشنده تماس بگیرید.
            </p>

            <div className="hero__cta">
              <Link
                to="/products/"
                className="btn btn-primary"
              >
                مشاهده فروشگاه‌ها
              </Link>

              <a
                href={ADMIN_URL}
                className="btn btn-outline"
                target="_blank"
                rel="noreferrer noopener"
              >
                ورود فروشندگان
              </a>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 18,
                marginTop: 24,
                color: "inherit",
                opacity: 0.8,
                fontSize: 13,
              }}
            >
              <span>
                ✓ فروشگاه‌های اختصاصی
              </span>

              <span>
                ✓ نمایش مدل سه‌بعدی
              </span>

              <span>
                ✓ پشتیبانی از AR
              </span>

              <span>
                ✓ تماس مستقیم با فروشنده
              </span>
            </div>
          </div>

          {/* HERO VISUAL — the brand logo only */}
          <div className="hero__visual hero-showcase">
            <Hero3DScene />
          </div>
        </div>
      </section>

      {/* FEATURE STRIP */}
      <section className="feature-strip" aria-label="مزایای پلتفرم">
        <div className="container">
          <div className="feature-strip__grid">
            <div className="feature-strip__item">
              <span className="feature-strip__icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg></span>
              <strong>نمای سه‌بعدی</strong><span>چرخاندن و زوم محصول در مرورگر</span>
            </div>
            <div className="feature-strip__item">
              <span className="feature-strip__icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4H5a1 1 0 0 0-1 1v3M16 4h3a1 1 0 0 1 1 1v3M8 20H5a1 1 0 0 1-1-1v-3M16 20h3a1 1 0 0 0 1-1v-3"/><path d="m9 9 3-2 3 2v4l-3 2-3-2V9Z"/></svg></span>
              <strong>تجربه واقعیت افزوده</strong><span>محصول را در فضای خودتان ببینید</span>
            </div>
            <div className="feature-strip__item">
              <span className="feature-strip__icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5 12.5V20h14v-7.5"/></svg></span>
              <strong>بازارچه فروشگاه‌ها</strong><span>ویترین اختصاصی هر فروشنده</span>
            </div>
            <div className="feature-strip__item">
              <span className="feature-strip__icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 5 6v5c0 4.5 2.9 8 7 10 4.1-2 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>
              <strong>فروشندگان معتبر</strong><span>معرفی مستقیم مشتری به فروشنده</span>
            </div>
          </div>
        </div>
      </section>

      {/* STORES */}
      <section className="section">
        <div className="container">
          <div
            className="section-head"
            style={{
              alignItems: "flex-end",
            }}
          >
            <div>
              <h2>فروشگاه‌ها</h2>

              <p>
                فروشگاه‌های فعال را ببینید و وارد فضای
                اختصاصی هر فروشنده شوید.
              </p>
            </div>

            <Link
              to="/products/"
              className="btn btn-outline btn-sm"
            >
              مشاهده همه فروشگاه‌ها
              <ArrowIcon />
            </Link>
          </div>

          {loading && featuredSellers.length === 0 ? (
            <div className="grid grid-4">
              {Array.from({ length: 8 }).map(
                (_, index) => (
                  <div
                    key={index}
                    className="skeleton"
                    style={{
                      aspectRatio: "1 / .82",
                      borderRadius: 18,
                    }}
                  />
                )
              )}
            </div>
          ) : featuredSellers.length === 0 ? (
            <div
              className="empty-state"
              style={{
                minHeight: 240,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
              }}
            >
              <div
                className="icon"
                style={{
                  marginBottom: 12,
                }}
              >
                🏪
              </div>

              <p
                style={{
                  margin: 0,
                }}
              >
                هنوز فروشگاه فعالی ثبت نشده است.
              </p>
            </div>
          ) : (
            <div className="grid grid-4">
              {featuredSellers.map((seller) => (
                <Link
                  key={seller.slug}
                  to={`/sellers/${encodeURIComponent(seller.slug)}/`}
                  className="card featured-store-card"
                  style={{
                    padding: 18,
                    display: "flex",
                    flexDirection: "column",
                    minWidth: 0,
                    textDecoration: "none",
                    height: "100%",
                  }}
                >
                  <div
                    className="featured-store-logo-wrap"
                    style={{
                      width: "100%",
                      aspectRatio: "1.65 / 1",
                      borderRadius: 16,
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                      background: "#fff",
                      marginBottom: 14,
                      ["--seller-logo-theme" as string]: seller.themeColor || "#eef2f6",
                    }}
                  >
                    {getSellerLogoUrl(seller.logoUrl) ? (
                      <img
                        src={getSellerLogoUrl(seller.logoUrl) || undefined}
                        alt={seller.storeName}
                        loading={seller === featuredSellers[0] || seller === featuredSellers[1] ? "eager" : "lazy"}
                        decoding="async"
                        fetchPriority={seller === featuredSellers[0] ? "high" : "auto"}
                        className="featured-store-logo"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          const fallback = event.currentTarget.nextElementSibling as HTMLElement | null;
                          if (fallback) fallback.style.display = "grid";
                        }}
                      />
                    ) : null}
                    <div className="seller-logo-fallback" style={{width:92,height:92,borderRadius:24,display:getSellerLogoUrl(seller.logoUrl)?"none":"grid",placeItems:"center",fontSize:24,fontWeight:900,letterSpacing:".03em"}}>{sellerInitials(seller.storeName)}</div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <div
                        className="featured-store-name"
                        style={{
                          fontWeight: 800,
                          lineHeight: 1.5,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {seller.storeName}
                      </div>

                      {seller.description && (
                        <div
                          className="featured-store-desc"
                          style={{
                            marginTop: 3,
                            fontSize: ".82rem",
                            lineHeight: 1.7,
                            color:
                              "var(--color-text-muted)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                          }}
                        >
                          {seller.description}
                        </div>
                      )}
                    </div>

                    <span
                      aria-hidden="true"
                      style={{
                        width: 32,
                        height: 32,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 10,
                        background:
                          "var(--surface-2, #f5f5f5)",
                        color:
                          "var(--color-text-muted)",
                        flexShrink: 0,
                      }}
                    >
                      <ArrowIcon />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SELLER CTA */}
      <section className="section">
        <div className="container">
          <div
            className="card"
            style={{
              padding: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                minWidth: 0,
                flex: "1 1 420px",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 10,
                  fontSize: 13,
                  fontWeight: 750,
                  color:
                    "var(--color-primary)",
                }}
              >
                <StoreIcon />
                فروشنده هستید؟
              </div>

              <h2
                style={{
                  margin: "0 0 8px",
                }}
              >
                فروشگاه خودتان را در {platformName} بسازید
              </h2>

              <p
                style={{
                  margin: 0,
                  color:
                    "var(--color-text-muted)",
                  lineHeight: 1.9,
                }}
              >
                محصولاتتان را با تصاویر، مدل سه‌بعدی
                و واقعیت افزوده معرفی کنید و مشتریان را
                مستقیماً به فروشگاه خودتان هدایت کنید.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <Link
                to="/products/"
                className="btn btn-primary"
              >
                مشاهده فروشگاه‌ها
              </Link>

              <a
                href={ADMIN_URL}
                className="btn btn-outline"
                target="_blank"
                rel="noreferrer noopener"
              >
                ورود فروشندگان
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>
                تجربه فروشگاه و محصول چگونه کار می‌کند؟
              </h2>

              <p>
                مسیر ساده‌ای برای پیدا کردن فروشگاه،
                بررسی محصولات و تماس با فروشنده.
              </p>
            </div>
          </div>

          <div className="steps">
            <div className="step">
              <div className="num">۱</div>

              <strong>پیدا کردن فروشگاه</strong>

              <p className="muted">
                فروشگاه موردنظر خود را از طریق جستجو یا فهرست فروشگاه‌ها پیدا کنید.
              </p>
            </div>

            <div className="step">
              <div className="num">۲</div>

              <strong>ورود به فروشگاه</strong>

              <p className="muted">
                وارد صفحه اختصاصی فروشگاه شوید و
                محصولات همان فروشنده را ببینید.
              </p>
            </div>

            <div className="step">
              <div className="num">۳</div>

              <strong>مشاهده سه‌بعدی و AR</strong>

              <p className="muted">
                مدل محصول را بچرخانید، بزرگ‌نمایی کنید
                و در صورت پشتیبانی، آن را در فضای واقعی
                خودتان مشاهده کنید.
              </p>
            </div>

            <div className="step">
              <div className="num">۴</div>

              <strong>تماس با فروشنده</strong>

              <p className="muted">
                در صورت تمایل، مستقیماً با فروشنده
                همان فروشگاه در تماس باشید.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section seo-topic-section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>راهنمای نمایش محصول با 3D و AR</h2>
              <p>با روش‌های معرفی تعاملی محصول و راهکارهای ویترین سه‌بعدی بیشتر آشنا شوید.</p>
            </div>
          </div>
          <div className="seo-topic-link-grid">
            <Link className="seo-topic-link" to="/3d-marketplace/">
              <span className="seo-topic-link__tag">3D MARKETPLACE</span>
              <strong>مارکت سه‌بعدی ایران</strong>
              <span>آشنایی با ویترین دیجیتال فروشگاه‌ها و محصولات سه‌بعدی</span>
            </Link>
            <Link className="seo-topic-link" to="/3d-product-viewer/">
              <span className="seo-topic-link__tag">3D VIEWER</span>
              <strong>نمایشگر سه‌بعدی محصول</strong>
              <span>بررسی مدل تعاملی و گالری تصویر محصول</span>
            </Link>
            <Link className="seo-topic-link" to="/augmented-reality-products/">
              <span className="seo-topic-link__tag">AUGMENTED REALITY</span>
              <strong>واقعیت افزوده محصولات</strong>
              <span>آشنایی با مشاهده مدل‌های سازگار در محیط اطراف</span>
            </Link>
          </div>
        </div>
      </section>
      {/* FAQ (answers also exist as FAQPage JSON-LD in the pre-rendered HTML) */}
      <section className="section home-faq" aria-labelledby="home-faq-title">
        <div className="container">
          <div className="section-head"><div><h2 id="home-faq-title">پرسش‌های متداول</h2><p>پاسخ کوتاه به رایج‌ترین سؤال‌ها درباره‌ی مارکت سه‌بعدی و AR</p></div></div>
          <div className="faq-list">
            {faqItems.map((f) => (
              <details key={f.q} className="faq-item"><summary>{f.q}</summary><p>{f.a}</p></details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="cta-banner" aria-label="شروع تجربه سه‌بعدی">
        <div className="container">
          <div className="cta-banner__inner">
            <div>
              <h2>آینده‌ی خرید را با 3D و AR تجربه کنید</h2>
              <p>محصولات را از همه زاویه ببینید و پیش از خرید، در فضای خانه‌ی خودتان قرار دهید.</p>
            </div>
            <Link to="/products/" className="btn">مشاهده فروشگاه‌ها</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
