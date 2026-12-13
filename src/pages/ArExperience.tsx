import React from "react";
import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { useSeo } from "../lib/seo";
import ProductCard from "../components/ProductCard";

const STEPS: Array<[string, string]> = [
  ["محصول را انتخاب کنید", "از بین محصولاتی که نشان 3D یا AR دارند یکی را باز کنید."],
  ["مدل را آماده کنید", "روی «مشاهده در AR» بزنید و چند ثانیه تا دریافت کامل مدل صبر کنید."],
  ["سطح را پیدا کنید", "گوشی را آهسته روی کف یا میز حرکت دهید تا سطح صاف تشخیص داده شود."],
  ["قرار دهید و تنظیم کنید", "مدل را روی سطح بگذارید؛ با دو انگشت بزرگ، کوچک و بچرخانید."],
];

export default function ArExperience() {
  const { products } = useData();
  useSeo({ title: "تجربه واقعیت افزوده (AR) | 3DMarketIran", description: "راهنمای دیدن محصولات در فضای واقعی با واقعیت افزوده: پیش‌نیازها، مراحل و نکته‌های ردیابی سطح.", canonicalPath: "/ar/" });
  const with3d = (products || []).filter((p) => p.models.some((m) => m.kind === "GLB" || m.kind === "GLTF")).slice(0, 8);
  return (
    <>
      <section className="section"><div className="container">
        <div className="section-head"><div><h1>تجربه واقعیت افزوده</h1><p>محصول را پیش از خرید در فضای خودتان ببینید</p></div></div>
        <div className="step-grid">
          {STEPS.map(([t, d], i) => (<div key={t} className="step-card"><span className="step-card__num">{new Intl.NumberFormat("fa-IR").format(i + 1)}</span><strong>{t}</strong><p>{d}</p></div>))}
        </div>
        <div className="req-grid">
          <div className="req-card"><h2>اندروید</h2><ul><li>مرورگر Chrome به‌روز</li><li>Google Play Services for AR (ARCore)</li><li>دسترسی دوربین و نور کافی</li></ul></div>
          <div className="req-card"><h2>iPhone و iPad</h2><ul><li>مرورگر Safari</li><li>محصول باید فایل USDZ داشته باشد</li><li>دسترسی دوربین</li></ul></div>
        </div>
      </div></section>
      <section className="section"><div className="container">
        <div className="section-head"><div><h2>محصولات قابل نمایش در AR</h2></div><Link to="/products/" className="btn btn-outline btn-sm">همه‌ی فروشگاه‌ها</Link></div>
        {with3d.length ? <div className="pin-grid">{with3d.map((p) => <div key={p.id}><ProductCard product={p} /></div>)}</div> : <div className="empty-state" style={{ padding: 32, textAlign: "center" }}>هنوز محصول سه‌بعدی منتشر نشده است.</div>}
      </div></section>
    </>
  );
}
