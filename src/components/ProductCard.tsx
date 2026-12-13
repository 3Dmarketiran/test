import React, { useState } from "react";
import { Link } from "react-router-dom";
import type { PublicProduct } from "../types";

const SAVED_KEY = "saved-products";

function readSaved(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeSaved(ids: string[]) {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event("saved-products-changed"));
  } catch {
    /* storage unavailable (private mode) — the toggle still works for this session */
  }
}

export default function ProductCard({ product, priority = false }: { product: PublicProduct; priority?: boolean }) {
  const primary = product.images.find((image) => image.isPrimary) ?? product.images[0];
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [saved, setSaved] = useState(() => (typeof window === "undefined" ? false : readSaved().includes(String(product.id))));
  const has3d = product.models.some((model) => model.kind === "GLB" || model.kind === "GLTF");
  const hasAr = product.models.some((model) => model.kind === "USDZ");

  const toggleSaved = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const id = String(product.id);
    const current = readSaved();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    writeSaved(next);
    setSaved(next.includes(id));
  };

  return (
    <article className="pin">
      <Link to={`/products/${encodeURIComponent(product.slug)}/`} className="pin__link" aria-label={`مشاهده ${product.name}`}>
        <div className={`pin__media${imageLoaded || imageError || !primary?.url ? " is-settled" : ""}`}>
          {primary?.url && !imageError ? (
            <img
              src={primary.url}
              alt={product.name}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={priority ? "high" : "auto"}
              width={720}
              height={720}
              onLoad={() => setImageLoaded(true)}
              onError={() => { setImageError(true); setImageLoaded(false); }}
              style={{ opacity: imageLoaded ? 1 : 0 }}
            />
          ) : (
            <div className="pin__fallback" role="img" aria-label={`تصویر ${product.name} در دسترس نیست`}>
              <span aria-hidden="true">□</span>
              <span>تصویر در دسترس نیست</span>
            </div>
          )}
          {(has3d || hasAr) && (
            <div className="pin__badges" aria-label="قابلیت‌های محصول">
              {has3d && <span>3D</span>}
              {hasAr && <span>AR</span>}
            </div>
          )}
        </div>
        <div className="pin__body">
          <h3 className="pin__title" title={product.name}>{product.name}</h3>
          <div className="pin__store">{product.seller?.storeName || "فروشگاه"}</div>
          {product.price != null ? (
            <div className="pin__price">{formatPrice(product.price)}</div>
          ) : (
            <div className="pin__price pin__price--contact">برای استعلام قیمت تماس بگیرید</div>
          )}
        </div>
      </Link>
      <button
        type="button"
        className={`pin__save${saved ? " is-saved" : ""}`}
        onClick={toggleSaved}
        aria-pressed={saved}
        aria-label={saved ? `حذف ${product.name} از ذخیره‌شده‌ها` : `ذخیره ${product.name}`}
      >
        {saved ? "ذخیره شد" : "ذخیره"}
      </button>
    </article>
  );
}

function formatPrice(value: number) {
  return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(value)} تومان`;
}
