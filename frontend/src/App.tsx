import { getProduct } from "./services/productService";
import { errorMessage } from "./services/api";
import React, { useState, useEffect } from "react";
import { useStore } from "./hooks/useStore";
import { ThemeProvider } from "./context/ThemeContext";
import { Navbar } from "./components/Layout/Navbar";
import { Footer } from "./components/Layout/Footer";
import { AdvancedSearch } from "./components/Search/AdvancedSearch";
import { Checkout } from "./pages/Checkout";
import { useAuth } from "./hooks/useAuth";
import { QuickViewModal } from "./components/Products/QuickViewModal";
import { Toast } from "./components/Common/Toast";

// Pages
import { Home } from "./pages/Home";
import { Products } from "./pages/Products";
import { ProductDetails } from "./pages/ProductDetails";
import { Stylist } from "./pages/Stylist";
import { Wishlist } from "./pages/Wishlist";
import { Profile } from "./pages/Profile";
import { EmailSecurity } from "./pages/EmailSecurity";
import { Admin } from "./pages/Admin";

import { Product } from "./types";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const { activePage } = useStore();
  useEffect(() => {
    useAuth.getState().refresh();
  }, []);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null,
  );

  const openQuickView = (p: Product) => {
    getProduct(p.id)
      .then(setQuickViewProduct)
      .catch((e) => useStore.getState().showToast(errorMessage(e), "error"));
  };
  const renderActivePage = () => {
    switch (activePage) {
      case "forgot-password":
      case "reset-password":
      case "verify-email":
        return <EmailSecurity key={activePage} mode={activePage} />;
      case "home":
        return <Home onQuickView={openQuickView} />;
      case "shop":
        return <Products onQuickView={openQuickView} />;
      case "details":
        return <ProductDetails />;
      case "stylist":
        return <Stylist onQuickView={openQuickView} />;
      case "wishlist":
        return <Wishlist onQuickView={openQuickView} />;
      case "checkout":
        return <Checkout />;
      case "profile":
        return <Profile />;
      case "admin":
        return <Admin />;
      default:
        return <Home onQuickView={openQuickView} />;
    }
  };

  return (
    <ThemeProvider>
      <div className="min-h-screen relative bg-[#faf9f6] text-neutral-900 dark:bg-[#050505] dark:text-white transition-colors duration-500 flex flex-col font-sans selection:bg-neutral-900 selection:text-white dark:selection:bg-white dark:selection:text-black overflow-x-hidden antialiased">
        {/* Cinematic Background Elements (Artistic Flair) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-5%] left-[-10%] w-[500px] h-[500px] md:w-[700px] md:h-[700px] bg-gradient-to-br from-indigo-500/10 dark:from-indigo-500/20 to-transparent rounded-full blur-[100px] md:blur-[130px] opacity-70 transition-opacity duration-500" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] md:w-[900px] md:h-[900px] bg-gradient-to-tl from-purple-500/10 dark:from-purple-500/15 to-transparent rounded-full blur-[120px] md:blur-[160px] opacity-70 transition-opacity duration-500" />
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.015] dark:opacity-[0.03] transition-opacity duration-500" />
        </div>

        {/* Main Header navigation */}
        <Navbar />

        {/* Dynamic page contents with transition effects */}
        <main className="flex-grow pt-20 relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderActivePage()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Global Footer */}
        <Footer />

        {/* Slide-out Shopping Bag Drawer */}
        <AdvancedSearch />

        {/* Pop-up Quick Curation Details */}
        <AnimatePresence>
          {quickViewProduct && (
            <QuickViewModal
              product={quickViewProduct}
              onClose={() => setQuickViewProduct(null)}
            />
          )}
        </AnimatePresence>

        {/* Floating Glassmorphic Toast array alerts */}
        <Toast />
      </div>
    </ThemeProvider>
  );
}
