import React, { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Layout from "./components/Layout";

import Home from "./pages/Home";
import Products from "./pages/Products";
import SeoLanding from "./pages/SeoLanding";
import ProductDetail from "./pages/ProductDetail";
import SellerStore from "./pages/SellerStore";
import Search from "./pages/Search";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Plans from "./pages/Plans";
import NotFound from "./pages/NotFound";
import { BlogList, BlogPostPage } from "./pages/Blog";
import Support from "./pages/Support";
import ArExperience from "./pages/ArExperience";
import Saved from "./pages/Saved";
import Legal from "./pages/Legal";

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
