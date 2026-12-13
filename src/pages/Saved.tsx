import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { useSeo } from "../lib/seo";
import ProductCard from "../components/ProductCard";

function readIds(): string[] {
  try { const v = JSON.parse(window.localStorage.getItem("saved-products") || "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}

export default function Saved() {
  const { products } = useData();
  const [ids, setIds] = useState<string[]>(() => readIds());
  useSeo({ title: "ذخیره‌شده‌ها | 3DMarketIran", description: "محصولاتی که ذخیره کرده‌اید.", canonicalPath: "/products/", noIndex: true });
  useEffect(() => {
    const sync = () => setIds(readIds());
    window.addEventListener("saved-products-changed", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("saved-products-changed", sync); window.removeEventListener("storage", sync); };
  }, []);
  const saved = (products || []).filter((p) => ids.includes(String(p.id)));
  return (
    <section className="section"><div className="container">
      <div className="section-head"><div><h1>ذخیره‌شده‌ها</h1><p>این فهرست فقط روی همین دستگاه نگه داشته می‌شود.</p></div></div>
      {saved.length ? <div className="pin-grid">{saved.map((p) => <div key={p.id}><ProductCard product={p} /></div>)}</div>
        : <div className="empty-state" style={{ padding: 40, textAlign: "center" }}><p>هنوز محصولی ذخیره نکرده‌اید.</p><Link to="/products/" className="btn btn-primary">دیدن فروشگاه‌ها</Link></div>}
    </div></section>
  );
}
