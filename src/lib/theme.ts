import type { PlatformSettings } from "../types";

/**
 * Applies white-label platform branding.
 *
 * Branding is driven entirely by the platform settings so the
 * public storefront can be customized without changing the
 * application source code.
 */

/* Brand greens for the storefront (dark / main / light). Legacy platform defaults were
 * indigo/violet/cyan (#3730A3, #7C3AED, #06B6D4), which showed up as blue words on the site. */
const BRAND_GREEN = { dark: "#0E5A45", main: "#0B7A5A", light: "#21B99A" };

function hueOf(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.08) return null; // greys stay as they are
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; return h < 0 ? h + 360 : h;
}
/** Blue, indigo and violet (hue 195-300) are replaced by the matching brand green. */
function greenIfBlue(color: string, fallback: string): string {
  const h = hueOf(color);
  return h !== null && h >= 195 && h <= 300 ? fallback : color;
}

export function applyBranding(
  settings: PlatformSettings | null
) {
  if (!settings) return;

  const root = document.documentElement;

  const colorPrimary = greenIfBlue(
    settings.colorPrimary || BRAND_GREEN.main, BRAND_GREEN.main);

  const colorSecondary = greenIfBlue(
    settings.colorSecondary || BRAND_GREEN.dark, BRAND_GREEN.dark);

  const colorAccent = greenIfBlue(
    settings.colorAccent || BRAND_GREEN.light, BRAND_GREEN.light);

  const colorBackground =
    settings.colorBackground || "#ffffff";

  const colorText =
    settings.colorText || "#111827";

  const fontFamily =
    settings.fontFamily?.trim() ||
    "system-ui";

  const platformName =
    settings.platformName?.trim() ||
    "3D Market";

  /* --------------------------------
   * CSS custom properties
   * -------------------------------- */

  root.style.setProperty(
    "--color-primary",
    colorPrimary
  );

  root.style.setProperty(
    "--color-secondary",
    colorSecondary
  );

  root.style.setProperty(
    "--color-accent",
    colorAccent
  );

  root.style.setProperty(
    "--color-background",
    colorBackground
  );

  root.style.setProperty(
    "--color-text",
    colorText
  );

  root.style.setProperty(
    "--font-family",
    `"${fontFamily}", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
  );

  /* Helpful aliases used by the responsive UI. */
  root.style.setProperty(
    "--brand-primary",
    colorPrimary
  );

  root.style.setProperty(
    "--brand-secondary",
    colorSecondary
  );

  root.style.setProperty(
    "--brand-accent",
    colorAccent
  );

  root.style.setProperty(
    "--brand-background",
    colorBackground
  );

  root.style.setProperty(
    "--brand-text",
    colorText
  );

  /* --------------------------------
   * Browser / document branding
   * -------------------------------- */

  document.title = platformName;

  let themeMeta =
    document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );

  if (!themeMeta) {
    themeMeta =
      document.createElement("meta");

    themeMeta.name = "theme-color";

    document.head.appendChild(themeMeta);
  }

  themeMeta.content = colorPrimary;

  /* --------------------------------
   * Favicon
   * -------------------------------- */

  if (settings.faviconUrl) {
    let favicon =
      document.querySelector<HTMLLinkElement>(
        'link[rel="icon"]'
      );

    if (!favicon) {
      favicon =
        document.createElement("link");

      favicon.rel = "icon";

      document.head.appendChild(favicon);
    }

    favicon.href = settings.faviconUrl;
  }

  /* --------------------------------
   * Apple mobile web-app branding
   * -------------------------------- */

  let appleMeta =
    document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-title"]'
    );

  if (!appleMeta) {
    appleMeta =
      document.createElement("meta");

    appleMeta.name =
      "apple-mobile-web-app-title";

    document.head.appendChild(appleMeta);
  }

  appleMeta.content = platformName;
}
