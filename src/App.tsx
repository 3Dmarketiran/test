import React, { Suspense, lazy, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Layout from "./components/Layout";

import Home from "./pages/Home";
const Products = lazy(() => import("./pages/Products"));
const SeoLanding = lazy(() => import("./pages/SeoLanding"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const SellerStore = lazy(() => import("./pages/SellerStore"));
const Search = lazy(() => import("./pages/Search"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Plans = lazy(() => import("./pages/Plans"));
import NotFound from "./pages/NotFound";
const BlogList = lazy(() => import("./pages/Blog").then((m) => ({ default: m.BlogList })));
const BlogPostPage = lazy(() => import("./pages/Blog").then((m) => ({ default: m.BlogPostPage })));
const Support = lazy(() => import("./pages/Support"));
const ArExperience = lazy(() => import("./pages/ArExperience"));
const Saved = lazy(() => import("./pages/Saved"));
const Legal = lazy(() => import("./pages/Legal"));

import { DataProvider, useData } from "./lib/data";
import { applyBranding } from "./lib/theme";
import SitePreloader from "./components/SitePreloader";
import IranVpnNotice from "./components/IranVpnNotice";

function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [location.pathname, location.search]);

  return null;
}

function BrandedApp() {
  const { settings } = useData();

  useEffect(() => {
    if (!settings) return;

    applyBranding(settings);
  }, [settings]);

  return (
    <>
      <ScrollToTop />

      <Suspense fallback={null}>
      <Routes>
        <Route element={<Layout />}>
          {/* Home */}
          <Route
            index
            element={<Home />}
          />

          {/* Products */}
          <Route
            path="products"
            element={<Products />}
          />

          <Route
            path="products/:slug"
            element={<ProductDetail />}
          />

          {/* Focused, crawlable SEO landing pages for 3D marketplace, viewer and AR intent. */}
          <Route path="3d-marketplace" element={<SeoLanding />} />
          <Route path="3d-product-viewer" element={<SeoLanding />} />
          <Route path="augmented-reality-products" element={<SeoLanding />} />

          {/* Sellers */}
          <Route
            path="sellers/:slug"
            element={<SellerStore />}
          />

          {/* Search */}
          <Route
            path="search"
            element={<Search />}
          />

          {/* Seller Plans */}
          <Route
            path="plans"
            element={<Plans />}
          />

          {/* About */}
          <Route
            path="about"
            element={<About />}
          />

          {/* Contact */}
          <Route
            path="contact"
            element={<Contact />}
          />

          <Route path="blog" element={<BlogList />} />
          <Route path="blog/:slug" element={<BlogPostPage />} />
          <Route path="support" element={<Support />} />
          <Route path="ar" element={<ArExperience />} />
          <Route path="saved" element={<Saved />} />
          <Route path="terms" element={<Legal />} />
          <Route path="privacy" element={<Legal />} />
          <Route path="cookies" element={<Legal />} />

          {/* 404 */}
          <Route
            path="*"
            element={<NotFound />}
          />
        </Route>
      </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <>
      <SitePreloader />
      <IranVpnNotice />
      <BrowserRouter>
        <DataProvider>
        <BrandedApp />
        </DataProvider>
      </BrowserRouter>
    </>
  );
}
