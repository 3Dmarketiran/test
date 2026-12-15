import React, { useEffect, useRef, useState } from "react";
import type { PublicProduct } from "../types";
import { track } from "../lib/analytics";

interface Props { product: PublicProduct; }
type ViewMode = "image" | "3d";
type ViewerStatus = "loading" | "ready" | "error";
type ARPreparation = "idle" | "preparing" | "prepared" | "failed";

function Icon({ name, size = 20 }: { name: "cube" | "ar" | "zoom" | "close" | "download" | "share" | "image" | "chevron-left" | "chevron-right" | "fullscreen" | "exit-fullscreen" | "ruler"; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (name === "cube") return <svg {...common}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg>;
  if (name === "ar") return <svg {...common}><path d="M8 4H5a1 1 0 0 0-1 1v3M16 4h3a1 1 0 0 1 1 1v3M8 20H5a1 1 0 0 1-1-1v-3M16 20h3a1 1 0 0 1-1-1v-3"/><path d="m9 9 3-2 3 2v4l-3 2-3-2V9Z"/><path d="m9 9 3 2 3-2M12 11v4"/></svg>;
  if (name === "zoom") return <svg {...common}><path d="m15 15 5 5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="M10.5 7.5v6M7.5 10.5h6"/></svg>;
  if (name === "close") return <svg {...common}><path d="m6 6 12 12M18 6 6 18"/></svg>;
  if (name === "download") return <svg {...common}><path d="M12 3v11M8 10l4 4 4-4M5 20h14"/></svg>;
  if (name === "share") return <svg {...common}><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/></svg>;
  if (name === "fullscreen") return <svg {...common}><path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/></svg>;
  if (name === "exit-fullscreen") return <svg {...common}><path d="M9 4v4a1 1 0 0 1-1 1H4M15 4v4a1 1 0 0 0 1 1h4M9 20v-4a1 1 0 0 0-1-1H4M15 20v-4a1 1 0 0 1 1-1h4"/></svg>;
  if (name === "ruler") return <svg {...common}><path d="m3 17 14-14 4 4L7 21l-4-4Z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></svg>;
  if (name === "chevron-left") return <svg {...common}><path d="m14 6-6 6 6 6"/></svg>;
  if (name === "chevron-right") return <svg {...common}><path d="m10 6 6 6-6 6"/></svg>;
  return <svg {...common}><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m5 17 4.5-4 3 2.5 2-2 4.5 4"/></svg>;
}


let modelViewerPromise: Promise<unknown> | null = null;
/** model-viewer (three.js) is ~1 MB: only fetch it when a 3D view is actually opened. */
function loadModelViewer() {
  if (!modelViewerPromise) modelViewerPromise = import("@google/model-viewer").catch((err) => { modelViewerPromise = null; throw err; });
  return modelViewerPromise;
}

const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
const cmLabel = (meters: number) => `${nf.format(Math.round(meters * 1000) / 10)} سانتی‌متر`;

type Orbit = { theta: number; phi: number };
type Box = { size: { x: number; y: number; z: number }; center: { x: number; y: number; z: number } };
const TWO_PI = Math.PI * 2;
const AXES = [
  { key: "x", label: "X", color: "#e0483e", v: [1, 0, 0] },
  { key: "y", label: "Y", color: "#2e9f5b", v: [0, 1, 0] },
  { key: "z", label: "Z", color: "#2f6fe0", v: [0, 0, 1] },
] as const;

// Camera (theta around Y, phi from +Y) -> screen projection of a world axis.
function projectAxis(v: readonly number[], { theta, phi }: Orbit) {
  const r = [Math.cos(theta), 0, -Math.sin(theta)];
  const u = [-Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)];
  const c = [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)];
  const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { sx: dot(v, r), sy: -dot(v, u), depth: dot(v, c) };
}

const SNAPS: { label: string; theta: number; phi: number }[] = [
  { label: "جلو", theta: 0, phi: Math.PI / 2 },
  { label: "پشت", theta: Math.PI, phi: Math.PI / 2 },
  { label: "چپ", theta: -Math.PI / 2, phi: Math.PI / 2 },
  { label: "راست", theta: Math.PI / 2, phi: Math.PI / 2 },
  { label: "بالا", theta: 0, phi: 0.05 },
  { label: "پایین", theta: 0, phi: Math.PI - 0.05 },
];

function AxisGizmo({ orbit, onDrag, onSnap }: { orbit: Orbit; onDrag: (dx: number, dy: number) => void; onSnap: (theta: number | null, phi: number) => void }) {
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const C = 55, L = 36;
  const tips = AXES.flatMap((a) => [1, -1].map((sign) => {
    const p = projectAxis(a.v.map((n) => n * sign), orbit);
    return { a, sign, ...p };
  })).sort((m, n) => m.depth - n.depth);
  const snapFor = (key: string, sign: number): [number | null, number] => {
    if (key === "x") return [sign * Math.PI / 2, Math.PI / 2];
    if (key === "z") return [sign > 0 ? 0 : Math.PI, Math.PI / 2];
    return [null, sign > 0 ? 0.05 : Math.PI - 0.05];
  };
  return (
    <svg className="axis-gizmo" viewBox="0 0 110 110" role="group" aria-label="جهت‌یاب سه‌بعدی؛ بکشید یا روی محور بزنید"
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 4) return;
        if (!d.moved) { d.moved = true; try { (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId); } catch { /* ignore */ } }
        d.x = e.clientX; d.y = e.clientY; onDrag(dx, dy);
      }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <circle cx={C} cy={C} r={52} className="axis-gizmo__bg" />
      {tips.map(({ a, sign, sx, sy, depth }) => {
        const x = C + sx * L, y = C + sy * L, pos = sign > 0;
        return (
          <g key={a.key + sign} opacity={0.45 + 0.55 * ((depth + 1) / 2)}>
            {pos && <line x1={C} y1={C} x2={x} y2={y} stroke={a.color} strokeWidth={3} strokeLinecap="round" />}
            <circle cx={x} cy={y} r={pos ? 10 : 6} fill={pos ? a.color : "#fff"} stroke={a.color} strokeWidth={2} className="axis-gizmo__tip"
              onClick={() => { const [t, ph] = snapFor(a.key, sign); onSnap(t, ph); }} />
            {pos && <text x={x} y={y + 3.6} textAnchor="middle" className="axis-gizmo__label" pointerEvents="none">{a.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export default function ProductViewer({ product }: Props) {
  const glb = product.models.find((m) => m.kind === "GLB" || m.kind === "GLTF");
  const usdz = product.models.find((m) => m.kind === "USDZ");
  const images = product.images;
  const poster = images.find((i) => i.isPrimary)?.url ?? images[0]?.url;
  const initialIndex = Math.max(0, images.findIndex((i) => i.url === poster));
  const [activeImage, setActiveImage] = useState(poster);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [viewMode, setViewMode] = useState<ViewMode>("image");
  const [status, setStatus] = useState<ViewerStatus>(glb ? "ready" : "ready");
  const [arSupported, setArSupported] = useState<boolean | null>(null);
  const [isIOSBrowser] = useState(() => typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent));
  const [arReady, setArReady] = useState(false);
  const [arPreparation, setArPreparation] = useState<ARPreparation>("idle");
  const [arMessage, setArMessage] = useState("");
  const arWaitRef = useRef<number | null>(null);
  const modelReadyRef = useRef(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageNaturalSize, setImageNaturalSize] = useState({ width: 4, height: 3 });
  const arSessionStartedRef = useRef(false);
  const viewerRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { if (viewMode === "3d") void loadModelViewer(); }, [viewMode]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [usingNativeFs, setUsingNativeFs] = useState(false);
  const [showDims, setShowDims] = useState(true);
  const [box, setBox] = useState<Box | null>(null);
  const [orbit, setOrbit] = useState<Orbit>({ theta: 0, phi: Math.PI / 2 });
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    setActiveImage(poster); setActiveIndex(initialIndex); setViewMode("image"); setStatus("ready"); setArSupported(null); setArReady(false); setArPreparation("idle"); setArMessage(""); if (arWaitRef.current) window.clearTimeout(arWaitRef.current); setImageError(false); setImageNaturalSize({ width: 4, height: 3 }); setLightboxOpen(false); modelReadyRef.current = false;
  }, [product.id, poster, initialIndex]);

  // Do not prefetch additional product photos: only the visible image and
  // near-viewport thumbnails should transfer bytes. This is intentionally
  // conservative for mobile data plans and egress-sensitive deployments.

  useEffect(() => {
    const el = viewerRef.current as (HTMLElement & { loaded?: boolean; updateComplete?: Promise<unknown> }) | null;
    if (!el || !glb) return;
    const syncLoaded = () => {
      const loaded = Boolean(el.loaded);
      modelReadyRef.current = loaded;
      if (loaded) {
        setStatus("ready");
        const canAr = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
        if (canAr === true) setArSupported(true);
        setArReady(true);
      }
    };
    syncLoaded();
    const onLoad = () => {
      modelReadyRef.current = true;
      setStatus("ready");
      const canAr = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
      if (canAr === true) setArSupported(true);
      setArReady(true);
    };
    const onError = () => {
      modelReadyRef.current = false;
      setStatus("error");
      setArReady(false);
    };
    const onArStatus = (event: Event) => {
      const detail = (event as CustomEvent).detail as { status?: string } | undefined;
      if (detail?.status === "session-started") {
        arSessionStartedRef.current = true;
        setArSupported(true);
        setArReady(true);
        track("AR_LAUNCH", { productId: product.id, sellerId: product.seller.id });
      } else if (detail?.status === "not-presenting") {
        // Do not remount model-viewer here. Remounting during the AR lifecycle
        // can leave the next click without a valid user-gesture target.
        arSessionStartedRef.current = false;
        const canAr = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
        if (canAr === true) setArSupported(true);
        if (modelReadyRef.current) setArReady(true);
      } else if (detail?.status === "failed") {
        // A failed launch must not permanently disable the AR control.
        const canAr = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
        if (canAr === true) setArSupported(true);
        if (modelReadyRef.current) setArReady(true);
      }
    };
    el.addEventListener("load", onLoad);
    el.addEventListener("error", onError);
    el.addEventListener("ar-status", onArStatus);
    const timer = window.setTimeout(() => {
      syncLoaded();
      const canAr = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
      if (canAr === true) setArSupported(true);
      if (modelReadyRef.current) setArReady(true);
    }, 500);
    return () => {
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onError);
      el.removeEventListener("ar-status", onArStatus);
      window.clearTimeout(timer);
    };
  }, [glb?.url, product.id]);

  useEffect(() => { track(glb ? "VIEWER_3D_OPEN" : "PRODUCT_DETAIL_VIEW", { productId: product.id, sellerId: product.seller.id }); }, [product.id]);

  const dims = product.dimensions;
  const selectImage = (url: string, index = images.findIndex((item) => item.url === url)) => { setActiveImage(url); setActiveIndex(Math.max(0, index)); setImageError(false); setImageNaturalSize({ width: 4, height: 3 }); setViewMode("image"); };
  const open3D = () => {
    if (!glb) return;
    setViewMode("3d");
    const el = viewerRef.current as (HTMLElement & { loaded?: boolean }) | null;
    if (modelReadyRef.current || Boolean(el?.loaded)) {
      modelReadyRef.current = true;
      setStatus("ready");
      const canAr = (el as unknown as { canActivateAR?: boolean }).canActivateAR;
      if (canAr === true) setArSupported(true);
      setArReady(true);
    } else {
      setStatus("ready");
    }
  };



  // Preparation is deliberately separate from launch: browsers may revoke the
  // transient user gesture after an async wait. A second explicit tap launches AR.
  const prepareAR = () => {
    if (!glb) return;
    setViewMode("3d");
    setArPreparation("preparing");
    setArMessage("");
    const el = viewerRef.current as (HTMLElement & { loaded?: boolean; activateAR?: () => Promise<void> | void }) | null;
    if (!el) {
      setArPreparation("failed");
      setArMessage("نمایشگر سه‌بعدی در دسترس نیست. دوباره تلاش کنید.");
      return;
    }
    if (Boolean(el.loaded) || modelReadyRef.current) {
      modelReadyRef.current = true;
      setArReady(true);
      setArPreparation("prepared");
      setArMessage("");
      launchAR();
      return;
    }
    const onLoad = () => {
      cleanup();
      modelReadyRef.current = true;
      setArReady(true);
      setArPreparation("prepared");
      setArMessage("");
    };
    const onError = () => {
      cleanup();
      setArPreparation("failed");
      setArMessage("دریافت یا آماده‌سازی مدل ناموفق بود. اتصال اینترنت را بررسی و دوباره تلاش کنید.");
    };
    const cleanup = () => {
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onError);
      if (arWaitRef.current) window.clearTimeout(arWaitRef.current);
      arWaitRef.current = null;
    };
    el.addEventListener("load", onLoad, { once: true });
    el.addEventListener("error", onError, { once: true });
    arWaitRef.current = window.setTimeout(() => {
      cleanup();
      if (Boolean(el.loaded)) onLoad();
      else {
        setArPreparation("failed");
        setArMessage("آماده‌سازی بیش از ۲۵ ثانیه طول کشید. اینترنت یا دسترسی به فایل مدل را بررسی کنید.");
      }
    }, 25000);
  };

  function launchAR() {
    const el = viewerRef.current as (HTMLElement & { activateAR?: () => Promise<void> | void }) | null;
    if (!el || !modelReadyRef.current) return;
    try {
      const result = el.activateAR?.();
      if (result && typeof (result as Promise<void>).catch === "function") {
        void (result as Promise<void>).catch(() => {
          setArMessage("اجرای AR انجام نشد. سازگاری مرورگر و مجوزهای دستگاه را بررسی کنید و دوباره بزنید.");
          setArPreparation("prepared");
        });
      }
    } catch {
      setArMessage("اجرای AR انجام نشد. دوباره تلاش کنید یا مدل سه‌بعدی را مشاهده کنید.");
    }
  }
  const onArButton = () => { if (arPreparation === "prepared" && modelReadyRef.current) launchAR(); else prepareAR(); };

  type OrbitViewer = HTMLElement & { getCameraOrbit?: () => { theta: number; phi: number; radius: number }; cameraOrbit?: string; fieldOfView?: string; jumpCameraToGoal?: () => void };
  // Orbit radius is clamped by min/max-camera-orbit on the element, so repeated taps cannot zoom through the model.
  const zoomBy = (factor: number) => {
    const el = viewerRef.current as OrbitViewer | null;
    if (!el?.getCameraOrbit) return;
    const o = el.getCameraOrbit();
    el.cameraOrbit = `${o.theta}rad ${o.phi}rad ${o.radius * factor}m`;
  };
  const resetView = () => {
    const el = viewerRef.current as OrbitViewer | null;
    if (!el) return;
    el.cameraOrbit = "auto auto auto";
    el.fieldOfView = "auto";
    el.jumpCameraToGoal?.();
  };


  type FsEl = HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void };
  type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
  const nativeFsActive = () => { const d = document as FsDoc; return (d.fullscreenElement || d.webkitFullscreenElement) === mainRef.current; };
  const enterFullscreen = async () => {
    const el = mainRef.current as FsEl | null; if (!el) return;
    setIsFullscreen(true);
    try {
      if (el.requestFullscreen) { await el.requestFullscreen(); setUsingNativeFs(true); }
      else if (el.webkitRequestFullscreen) { await el.webkitRequestFullscreen(); setUsingNativeFs(true); }
      else setUsingNativeFs(false);
    } catch { setUsingNativeFs(false); /* CSS fullscreen fallback (iOS Safari) */ }
  };
  const exitFullscreen = () => {
    const d = document as FsDoc;
    if (nativeFsActive()) { try { void (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.()); } catch { /* ignore */ } }
    setIsFullscreen(false); setUsingNativeFs(false);
  };
  const toggleFullscreen = () => (isFullscreen ? exitFullscreen() : void enterFullscreen());

  useEffect(() => {
    const onChange = () => { if (!nativeFsActive()) { setIsFullscreen((on) => (on && usingNativeFs ? false : on)); } };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => { document.removeEventListener("fullscreenchange", onChange); document.removeEventListener("webkitfullscreenchange", onChange); };
  }, [usingNativeFs]);
  useEffect(() => {
    if (!isFullscreen || usingNativeFs) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") exitFullscreen(); };
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [isFullscreen, usingNativeFs]);
  useEffect(() => { if (viewMode !== "3d" && isFullscreen) exitFullscreen(); }, [viewMode]);
  useEffect(() => {
    if (!isFullscreen) return;
    const marked: HTMLElement[] = [];
    for (let n = mainRef.current?.parentElement ?? null; n && n !== document.documentElement; n = n.parentElement) { n.setAttribute("data-fs-ancestor", ""); marked.push(n); }
    document.documentElement.classList.add("has-fs-viewer");
    return () => { marked.forEach((n) => n.removeAttribute("data-fs-ancestor")); document.documentElement.classList.remove("has-fs-viewer"); };
  }, [isFullscreen]);

  // Measure the loaded model so dimension lines match its real bounding box.
  useEffect(() => {
    const el = viewerRef.current as (HTMLElement & { getDimensions?: () => { x: number; y: number; z: number }; getBoundingBoxCenter?: () => { x: number; y: number; z: number } }) | null;
    if (!el || !glb || !isFullscreen || !arReady) return;
    try {
      const size = el.getDimensions?.(); const center = el.getBoundingBoxCenter?.();
      if (size && center && size.x > 0 && size.y > 0 && size.z > 0) setBox({ size: { x: size.x, y: size.y, z: size.z }, center: { x: center.x, y: center.y, z: center.z } });
    } catch { /* ignore */ }
  }, [isFullscreen, arReady, glb?.url]);

  // Keep the XYZ gizmo in sync with the camera, and draw dimension lines on top of the model.
  useEffect(() => {
    const el = viewerRef.current as (HTMLElement & { getCameraOrbit?: () => { theta: number; phi: number }; queryHotspot?: (n: string) => { canvasPosition: { x: number; y: number } } | null }) | null;
    if (!el || !isFullscreen || viewMode !== "3d") return;
    let raf = 0; let last = "";
    const loop = () => {
      const o = el.getCameraOrbit?.();
      if (o) { const k = `${o.theta.toFixed(3)}|${o.phi.toFixed(3)}`; if (k !== last) { last = k; setOrbit({ theta: o.theta, phi: o.phi }); } }
      if (showDims && box) {
        const pt = (n: string) => el.queryHotspot?.(n)?.canvasPosition;
        const p = [pt("hotspot-dim-p0"), pt("hotspot-dim-p1"), pt("hotspot-dim-p2"), pt("hotspot-dim-p3")];
        if (p.every(Boolean)) {
          const segs: [number, number][] = [[0, 1], [1, 2], [1, 3]];
          segs.forEach(([a, b], i) => {
            const ln = lineRefs.current[i]; const lb = labelRefs.current[i];
            if (ln) { ln.setAttribute("x1", String(p[a]!.x)); ln.setAttribute("y1", String(p[a]!.y)); ln.setAttribute("x2", String(p[b]!.x)); ln.setAttribute("y2", String(p[b]!.y)); }
            if (lb) {
              const host = lb.parentElement; const w = host?.clientWidth ?? 0; const h = host?.clientHeight ?? 0;
              const hw = lb.offsetWidth / 2 + 8, hh = lb.offsetHeight / 2 + 8;
              const cx = (p[a]!.x + p[b]!.x) / 2, cy = (p[a]!.y + p[b]!.y) / 2;
              lb.style.left = `${w ? Math.min(Math.max(cx, hw), w - hw) : cx}px`;
              lb.style.top = `${h ? Math.min(Math.max(cy, hh + 56), h - hh - 190) : cy}px`;
            }
          });
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isFullscreen, viewMode, showDims, box]);

  const setCamera = (theta: number | null, phi: number, jump = false) => {
    const el = viewerRef.current as OrbitViewer | null; if (!el?.getCameraOrbit) return;
    const o = el.getCameraOrbit();
    let t = theta ?? o.theta;
    if (theta != null) t = theta + TWO_PI * Math.round((o.theta - theta) / TWO_PI); // shortest way round
    const ph = Math.min(Math.PI - 0.05, Math.max(0.05, phi));
    el.cameraOrbit = `${t}rad ${ph}rad ${o.radius}m`;
    if (jump) el.jumpCameraToGoal?.();
  };
  const dragGizmo = (dx: number, dy: number) => {
    const el = viewerRef.current as OrbitViewer | null; if (!el?.getCameraOrbit) return;
    const o = el.getCameraOrbit();
    setCamera(o.theta - dx * 0.014, o.phi - dy * 0.014, true);
  };

  const previousImage = () => { if (!images.length) return; const next = (activeIndex - 1 + images.length) % images.length; selectImage(images[next].url, next); };
  const nextImage = () => { if (!images.length) return; const next = (activeIndex + 1) % images.length; selectImage(images[next].url, next); };
  const saveImage = async () => {
    const url = activeImage || poster; if (!url) return;
    try { const response = await fetch(url, { mode: "cors" }); const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = objectUrl; link.download = `${product.slug || "product"}-image.${blob.type.includes("png") ? "png" : "webp"}`; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(objectUrl); } catch { window.open(url, "_blank", "noopener,noreferrer"); }
  };
  const shareImage = async () => {
    const url = activeImage || poster; if (!url) return;
    try { if (navigator.share) await navigator.share({ title: product.name, url }); else await navigator.clipboard.writeText(url); } catch { /* cancelled */ }
  };
  const onLightboxKey = (event: React.KeyboardEvent) => { if (event.key === "Escape") setLightboxOpen(false); if (event.key === "ArrowLeft") previousImage(); if (event.key === "ArrowRight") nextImage(); };

  return <div className="product-viewer-ref">
    <div className="product-viewer-ref__rail" aria-label="رسانه‌های محصول">
      {images.map((img, index) => <button key={`${img.url}-${index}`} type="button" className={`product-media-thumb ${viewMode === "image" && index === activeIndex ? "is-active" : ""}`} onClick={() => selectImage(img.url, index)} aria-label={`تصویر ${index + 1} محصول`}><img src={img.url} alt="" loading={index === 0 ? "eager" : "lazy"} decoding="async" width={76} height={76} onError={(e) => { e.currentTarget.style.opacity = "0.3"; }} /></button>)}
      {glb && <button type="button" className={`product-media-thumb product-media-thumb--tool ${viewMode === "3d" ? "is-active" : ""}`} onClick={open3D} aria-label="نمایش سه‌بعدی"><Icon name="cube" size={27} /><span>3D</span></button>}
      
    </div>
    {(usdz?.url || glb) && <div className="product-actions" role="group" aria-label="انتخاب روش مشاهده محصول">
      {glb && <button type="button" className={`btn ${viewMode === "3d" ? "btn-dark" : "btn-primary"}`} onClick={open3D} aria-label="مشاهده مدل سه‌بعدی"><Icon name="cube" size={20} />مشاهده سه‌بعدی</button>}
      {isIOSBrowser && usdz?.url
        ? <a className="btn btn-outline" href={usdz.url} rel="ar" aria-label="مشاهده در واقعیت افزوده (iPhone)"><img src={poster || "/favicon.ico"} alt="" width={24} height={24} /><Icon name="ar" size={20} />مشاهده در AR</a>
        : glb && <button type="button" className="btn btn-outline" onClick={onArButton} disabled={arPreparation === "preparing"} aria-label="مشاهده در واقعیت افزوده"><Icon name="ar" size={20} />{arPreparation === "preparing" ? "در حال بارگذاری مدل…" : arPreparation === "failed" ? "تلاش مجدد برای AR" : "مشاهده در AR"}</button>}
    </div>}
    <div ref={mainRef} className={`product-viewer-ref__main ${viewMode === "image" ? "is-image-mode" : "is-3d-mode"} ${isFullscreen ? "is-fullscreen" : ""}`} style={{ "--product-image-ratio": `${imageNaturalSize.width} / ${imageNaturalSize.height}` } as React.CSSProperties}>
      {viewMode === "image" && activeImage && !imageError ? <button className="product-main-media" type="button" onClick={() => setLightboxOpen(true)} aria-label="بزرگ‌نمایی تصویر محصول"><img src={activeImage} alt={product.name} loading="eager" decoding="async" fetchPriority="high" onLoad={(event) => { const image = event.currentTarget; if (image.naturalWidth > 0 && image.naturalHeight > 0) setImageNaturalSize({ width: image.naturalWidth, height: image.naturalHeight }); }} onError={() => { const next = images.findIndex((item) => item.url === activeImage); if (images.length > 1 && next >= 0) { const fallbackIndex = next < images.length - 1 ? next + 1 : 0; const fallback = images[fallbackIndex]; setActiveImage(fallback.url); setActiveIndex(fallbackIndex); setImageNaturalSize({ width: 4, height: 3 }); setImageError(false); } else { setImageError(true); } }} /><span className="product-main-media__zoom"><Icon name="zoom" size={18} /></span></button> : null}
      {viewMode === "image" && imageError ? <div className="product-viewer-error"><Icon name="image" size={38} /><strong>تصویر انتخاب‌شده بارگذاری نشد.</strong><button type="button" className="viewer-action" onClick={() => { setImageError(false); if (images.length > 1) nextImage(); }}>تصویر بعدی</button></div> : null}
      {glb ? <div className={`product-main-3d ${viewMode === "3d" ? "is-visible" : "is-preloaded"}`}>
        <model-viewer ref={viewerRef as React.RefObject<HTMLElement>} src={viewMode === "3d" ? glb.url : undefined} crossorigin="anonymous" ios-src={viewMode === "3d" ? usdz?.url : undefined} alt={product.name} poster={poster} camera-controls {...(isFullscreen ? {} : { "auto-rotate": true })} loading="lazy" shadow-intensity="1" exposure="1" ar ar-modes="webxr scene-viewer quick-look" reveal="auto" interaction-prompt="none" ar-scale="auto" ar-placement="floor" min-camera-orbit="auto auto 40%" max-camera-orbit="auto auto 260%" touch-action="pan-y" className="product-model-viewer" onLoad={() => { modelReadyRef.current = true; setStatus("ready"); setArReady(true); }} onError={() => { modelReadyRef.current = false; setStatus("error"); setArReady(false); }}>
          {/* Hides model-viewer's built-in AR icon; AR is launched from the "مشاهده در AR" button above. */}
          <button slot="ar-button" type="button" hidden aria-hidden="true" tabIndex={-1} style={{ display: "none" }} />
          {isFullscreen && box ? ([
            [-1, -1, 1], [1, -1, 1], [1, 1, 1], [1, -1, -1],
          ] as const).map(([sx, sy, sz], i) => (
            <button key={i} slot={`hotspot-dim-p${i}`} type="button" className="dim-hotspot" tabIndex={-1} aria-hidden="true"
              data-position={`${box.center.x + sx * box.size.x / 2}m ${box.center.y + sy * box.size.y / 2}m ${box.center.z + sz * box.size.z / 2}m`} data-normal="0 1 0" />
          )) : null}
        </model-viewer>
        {isFullscreen && showDims && box && viewMode === "3d" ? (
          <div className="dim-overlay" aria-hidden="true">
            <svg width="100%" height="100%">
              {[0, 1, 2].map((i) => <line key={i} ref={(n) => { lineRefs.current[i] = n; }} stroke="#0f766e" strokeWidth={2.5} strokeLinecap="round" strokeDasharray="6 4" />)}
            </svg>
            {[
              { k: "عرض", v: dims?.widthM },
              { k: "ارتفاع", v: dims?.heightM },
              { k: "عمق", v: dims?.depthM },
            ].map((d, i) => d.v ? <div key={i} className="dim-label" ref={(n) => { labelRefs.current[i] = n; }}>{d.k}: {cmLabel(d.v)}</div> : null)}
          </div>
        ) : null}
        {viewMode === "3d" && status !== "error" ? (
          <div className="viewer-zoom" role="group" aria-label="کنترل بزرگ‌نمایی">
            <button type="button" onClick={() => zoomBy(0.8)} aria-label="بزرگ‌نمایی">+</button>
            <button type="button" onClick={() => zoomBy(1.25)} aria-label="کوچک‌نمایی">−</button>
            <button type="button" onClick={resetView} aria-label="بازنشانی نما">↺</button>
            <button type="button" onClick={toggleFullscreen} aria-label={isFullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"} title={isFullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}><Icon name={isFullscreen ? "exit-fullscreen" : "fullscreen"} size={20} /></button>
          </div>
        ) : null}
        {isFullscreen && viewMode === "3d" ? (
          <>
            <button type="button" className="fs-close" onClick={exitFullscreen} aria-label="بستن تمام‌صفحه"><Icon name="close" size={20} /><span>بستن</span></button>
            <div className="fs-panel" dir="rtl">
              <strong className="fs-panel__title">{product.name}</strong>
              {(dims?.widthM || dims?.heightM || dims?.depthM) ? (
                <div className="fs-dims">
                  <span className="fs-dims__row"><b>عرض</b> {dims?.widthM ? cmLabel(dims.widthM) : "—"}</span>
                  <span className="fs-dims__row"><b>ارتفاع</b> {dims?.heightM ? cmLabel(dims.heightM) : "—"}</span>
                  <span className="fs-dims__row"><b>عمق</b> {dims?.depthM ? cmLabel(dims.depthM) : "—"}</span>
                  <button type="button" className={`fs-chip ${showDims ? "is-on" : ""}`} onClick={() => setShowDims((v) => !v)} aria-pressed={showDims}><Icon name="ruler" size={16} />خطوط ابعاد</button>
                </div>
              ) : <span className="fs-dims__row">ابعاد این محصول ثبت نشده است.</span>}
              <div className="fs-views" role="group" aria-label="نماهای مختلف">
                {SNAPS.map((v) => <button key={v.label} type="button" className="fs-chip" onClick={() => setCamera(v.theta, v.phi)}>{v.label}</button>)}
              </div>
            </div>
            <div className="fs-gizmo"><AxisGizmo orbit={orbit} onDrag={dragGizmo} onSnap={(t, ph) => setCamera(t, ph)} /></div>
          </>
        ) : null}
        {viewMode === "3d" && arPreparation === "failed" && arMessage ? <div className="ar-preparation-status" role="status" aria-live="polite">{arMessage}<button type="button" onClick={prepareAR}>تلاش مجدد</button></div> : null}
        {viewMode === "3d" && status === "error" && <div className="product-viewer-error"><strong>بارگذاری مدل سه‌بعدی ناموفق بود.</strong>{poster && <button type="button" className="viewer-action" onClick={() => { setViewMode("image"); setImageError(false); }}>نمایش تصاویر محصول</button>}</div>}
      </div> : viewMode !== "image" ? <div className="product-viewer-error"><Icon name="image" size={38} /><strong>تصویر محصول در دسترس نیست.</strong></div> : null}
      {dims?.realWorldScale && (dims.widthM || dims.heightM || dims.depthM) && <span className="product-scale-badge">✓ مقیاس واقعی</span>}
      <div className="product-viewer-controls">
        <div className="product-main-media__bottom">{glb && <button type="button" className={`product-mode-pill ${viewMode === "3d" ? "is-active" : ""}`} onClick={open3D}><Icon name="cube" size={19} />نمای سه‌بعدی</button>}<div className="product-dots" aria-label="تصاویر محصول">{images.map((img, index) => <button key={`${img.url}-dot`} type="button" aria-label={`رفتن به تصویر ${index + 1}`} className={viewMode === "image" && index === activeIndex ? "is-active" : ""} onClick={() => selectImage(img.url, index)} />)}</div></div>
      </div>
    </div>
    {lightboxOpen && activeImage && <div className="product-lightbox" role="dialog" aria-modal="true" aria-label={`تصویر بزرگ ${product.name}`} onClick={() => setLightboxOpen(false)} onKeyDown={onLightboxKey} tabIndex={-1}><div className="product-lightbox__frame" onClick={(event) => event.stopPropagation()}><button className="product-lightbox__close" type="button" onClick={() => setLightboxOpen(false)} aria-label="بستن"><Icon name="close" size={22} /></button>{images.length > 1 && <><button className="product-lightbox__arrow product-lightbox__arrow--right" type="button" onClick={nextImage} aria-label="تصویر بعدی"><Icon name="chevron-right" size={28} /></button><button className="product-lightbox__arrow product-lightbox__arrow--left" type="button" onClick={previousImage} aria-label="تصویر قبلی"><Icon name="chevron-left" size={28} /></button></>}<img className="product-lightbox__image" src={activeImage} alt={product.name} /><div className="product-lightbox__actions"><button type="button" className="product-lightbox__action" onClick={saveImage}><Icon name="download" size={18} /> ذخیره تصویر</button><button type="button" className="product-lightbox__action" onClick={shareImage}><Icon name="share" size={18} /> اشتراک‌گذاری</button></div></div></div>}
  </div>;
}
