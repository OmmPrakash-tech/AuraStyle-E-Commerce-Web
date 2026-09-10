import { getProduct } from "../services/productService";
import { errorMessage } from "../services/api";
import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { useStore } from "../hooks/useStore";
import { formatPrice } from "../utils/format";
import { Heart, Trash2, ShoppingBag, Search, Sparkles } from "lucide-react";
import { Button } from "../components/Common/Button";

export const Wishlist: React.FC<{ onQuickView: (product: any) => void }> = ({
  onQuickView,
}) => {
  const { wishlist, toggleWishlist, addToCart, showToast, setActivePage } =
    useStore();

  const handleRemove = (product: any, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
    showToast(`${product.name} removed from your favorites.`, "success");
  };

  const handleMoveToCart = async (product: any, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const fresh = await getProduct(product.id);
      addToCart(fresh, 1, fresh.sizes?.[0], fresh.colors?.[0]?.hex);
      toggleWishlist(product);
      showToast("Moved to your bag.");
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  };

  return (
    <div
      className="max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20 space-y-12"
      id="wishlist-page"
    >
      {/* Page Header */}
      <div className="text-center md:text-left space-y-3 pb-8 border-b border-neutral-150 dark:border-neutral-900/60">
        <span className="text-xs font-mono text-amber-500 uppercase tracking-[0.25em] block">
          YOUR SAVED GARMENTS
        </span>
        <h1 className="text-4xl md:text-6xl font-sans font-medium text-neutral-900 dark:text-white tracking-tight leading-none">
          Favorites
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 dark:text-neutral-500 max-w-xl leading-relaxed">
          Your personal gallery of highly coveted items. Keep them saved here
          for custom outfit coordination, or move them directly into your
          dressing room.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {wishlist.length === 0 ? (
          // BEAUTIFUL EMPTY STATE
          <motion.div
            key="wishlist-empty"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center py-24 flex flex-col items-center justify-center space-y-4 bg-neutral-50 dark:bg-neutral-950/20 rounded-3xl border border-neutral-100 dark:border-neutral-900/60 p-6"
          >
            <div className="relative">
              <Heart className="w-12 h-12 text-neutral-300 dark:text-neutral-800 stroke-[1.2] animate-pulse" />
              <div className="absolute top-0 right-0 w-3 h-3 bg-amber-500 rounded-full animate-ping" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-sans font-medium uppercase tracking-widest text-neutral-855 dark:text-neutral-300">
                Your gallery is vacant
              </h3>
              <p className="text-xs text-neutral-400 dark:text-neutral-500 max-w-xs mx-auto leading-relaxed">
                Add luxury items as you browse our collections, or request
                custom selections from your Personal Stylist.
              </p>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-4">
              <Button variant="primary" onClick={() => setActivePage("shop")}>
                Browse Catalog
              </Button>
              <Button
                variant="secondary"
                onClick={() => setActivePage("stylist")}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse mr-2" />
                Ask Stylist AI
              </Button>
            </div>
          </motion.div>
        ) : (
          // WISHLIST GRID
          <motion.div
            key="wishlist-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            <AnimatePresence>
              {wishlist.map((item, idx) => (
                <motion.div
                  key={item.id}
                  id={`product-card-${item.id}`}
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -15 }}
                  transition={{ type: "spring", damping: 20 }}
                  onClick={() => onQuickView(item)}
                  className="group border border-neutral-150 dark:border-neutral-900 bg-white dark:bg-neutral-950/40 rounded-2xl overflow-hidden cursor-pointer flex flex-col"
                >
                  {/* Photo area */}
                  <div className="relative w-full aspect-[4/5] overflow-hidden bg-neutral-50 dark:bg-neutral-900">
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />

                    {/* Delete overlay click */}
                    <button
                      onClick={(e) => handleRemove(item, e)}
                      className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-white dark:bg-neutral-950/80 dark:hover:bg-neutral-950 border border-white/10 dark:border-neutral-900 text-neutral-400 hover:text-rose-500 cursor-pointer transition-colors z-10"
                      title="Remove Favorite"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Description details */}
                  <div className="p-4 flex-1 flex flex-col justify-between border-t border-neutral-150 dark:border-neutral-900">
                    <div className="space-y-1">
                      <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">
                        {item.brand}
                      </span>
                      <h4 className="text-xs font-sans font-medium text-neutral-900 dark:text-neutral-100 line-clamp-1">
                        {item.name}
                      </h4>
                      <span className="text-xs font-mono font-medium text-neutral-900 dark:text-white block pt-1">
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    <button
                      onClick={(e) => handleMoveToCart(item, e)}
                      className="mt-3 w-full py-2 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-700 dark:text-neutral-300 hover:bg-neutral-950 dark:hover:bg-white hover:text-white dark:hover:text-neutral-950 transition-all text-xs font-mono uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Move to dressing
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
