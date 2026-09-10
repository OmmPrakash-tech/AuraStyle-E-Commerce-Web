import { useDialog } from "../../hooks/useDialog";
import { errorMessage } from "../../services/api";
import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../../types";
import { useStore } from "../../hooks/useStore";
import { formatPrice } from "../../utils/format";
import { X, ShoppingBag, ArrowRight, Check, Star } from "lucide-react";
import { cn } from "../../utils/cn";
import { Button } from "../Common/Button";

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  onClose,
}) => {
  const dialogRef = useDialog(!!product, onClose);
  const { addToCart, showToast, setActivePage, setActiveProductId } =
    useStore();
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [activeImg, setActiveImg] = useState<string>("");

  React.useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes?.[0] || "");
      setSelectedColor(product.colors?.[0]?.hex || "");
      setActiveImg(product.images[0]);
    }
  }, [product]);

  if (!product) return null;

  const handleAddToCart = () => {
    try {
      addToCart(product, 1, selectedSize, selectedColor);
      showToast("Added to your bag.");
      onClose();
    } catch (e) {
      showToast(errorMessage(e), "error");
    }
  };

  const handleExamineFullDetails = () => {
    setActiveProductId(product.id);
    setActivePage("details");
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-8 select-none">
        {/* Backdrop glassmorphism blur */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          aria-label="Close dialog"
          className="fixed inset-0 bg-neutral-950/60 backdrop-blur-md"
        />

        {/* Dialog panel */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 220 }}
          className="relative w-full max-w-4xl bg-white/95 dark:bg-neutral-950/95 border border-neutral-150 dark:border-neutral-900 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-xl flex flex-col md:flex-row z-10 max-h-[90vh] overflow-y-auto"
          id="quickview-modal"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Product quick view"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-5 right-5 p-2 rounded-full border border-neutral-200 dark:border-neutral-800 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors z-20"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left: Gallery Panel with smooth fade */}
          <div className="w-full md:w-1/2 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-neutral-150 dark:border-neutral-900">
            <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-neutral-50 dark:bg-neutral-900">
              <img
                src={activeImg}
                alt={product.name}
                className="w-full h-full object-cover object-top"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Thumbnail selector */}
            {product.images.length > 1 && (
              <div className="flex gap-2.5 mt-4 overflow-x-auto pb-1 no-scrollbar justify-center">
                {product.images.map((img) => (
                  <button
                    key={img}
                    onClick={() => setActiveImg(img)}
                    className={cn(
                      "w-14 h-16 rounded-lg overflow-hidden border cursor-pointer flex-shrink-0 transition-all duration-300",
                      activeImg === img
                        ? "border-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.25)]"
                        : "border-neutral-200 dark:border-neutral-800",
                    )}
                  >
                    <img
                      src={img}
                      alt="Thumbnail spec"
                      className="w-full h-full object-cover object-top"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Specifications & Curating details */}
          <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[50vh] md:max-h-[80vh]">
            <div className="space-y-6">
              {/* Product title headers */}
              <div className="space-y-1.5">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-400">
                  {product.brand}
                </span>
                <h2 className="text-xl md:text-2xl font-sans font-medium text-neutral-900 dark:text-white leading-tight">
                  {product.name}
                </h2>

                <div className="flex items-center gap-4 pt-1">
                  <span className="text-lg font-mono font-medium text-neutral-900 dark:text-white">
                    {formatPrice(product.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-mono text-neutral-500">
                      {product.rating} ({product.reviewCount} concierge reviews)
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {product.description}
              </p>

              {/* Sizes swatches */}
              {product.sizes && (
                <div className="space-y-2.5">
                  <span className="text-xs font-mono text-neutral-400 uppercase tracking-widest block">
                    Select Garment Size
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSize(s)}
                        className={cn(
                          "px-4 py-2 border rounded-xl text-xs font-mono transition-all duration-300 cursor-pointer",
                          selectedSize === s
                            ? "bg-neutral-900 text-white border-transparent dark:bg-white dark:text-neutral-950 shadow-md font-bold"
                            : "border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400 hover:border-neutral-450 dark:hover:border-neutral-550",
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Colors swatches */}
              {product.colors && (
                <div className="space-y-2.5">
                  <span className="text-xs font-mono text-neutral-400 uppercase tracking-widest block">
                    Choose Premium Finish
                  </span>
                  <div className="flex gap-3">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        onClick={() => setSelectedColor(c.hex)}
                        className={cn(
                          "w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-300 cursor-pointer relative",
                          selectedColor === c.hex
                            ? "border-neutral-900 dark:border-white ring-2 ring-amber-500/30"
                            : "border-neutral-200 dark:border-neutral-800",
                        )}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      >
                        {selectedColor === c.hex && (
                          <Check
                            className={cn(
                              "w-3.5 h-3.5",
                              c.hex === "#F5F5DC" || c.hex === "#F3E5AB"
                                ? "text-neutral-950"
                                : "text-white",
                            )}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pay actions */}
            <div className="space-y-3 pt-8 border-t border-neutral-150 dark:border-neutral-900 mt-6">
              <Button
                variant="primary"
                className="w-full"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
              >
                <ShoppingBag className="w-4 h-4 mr-2" />
                {product.stock > 0 ? "Add to bag" : "Out of stock"}
              </Button>

              <button
                onClick={handleExamineFullDetails}
                className="w-full py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-all text-xs font-mono uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                Examine All Specifications
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
