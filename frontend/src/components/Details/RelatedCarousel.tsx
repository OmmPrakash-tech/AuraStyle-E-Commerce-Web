import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { getProducts } from "../../services/productService";
import { Product } from "../../types";
import { useStore } from "../../hooks/useStore";
import { formatPrice } from "../../utils/format";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface RelatedCarouselProps {
  currentProduct: Product;
}

export const RelatedCarousel: React.FC<RelatedCarouselProps> = ({
  currentProduct,
}) => {
  const { setActiveProductId, showToast } = useStore();
  const carouselRef = useRef<HTMLDivElement>(null);

  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getProducts({
          category: currentProduct.category,
          limit: 8,
        });
        setProducts(data);
      } catch (error) {
        console.error("Failed to load products:", error);
      }
    };

    fetchProducts();
  }, [currentProduct.id]);

  const related = products.filter(
    (p) => p.category === currentProduct.category && p.id !== currentProduct.id,
  );

  // Fallback to general products if no same-category items
  const items =
    related.length > 0
      ? related
      : products.filter((p) => p.id !== currentProduct.id);

  const scroll = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    const scrollAmount = 300;
    carouselRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  const handleProductSelect = (id: number, name: string) => {
    setActiveProductId(id);
    // Smooth scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`Inspecting ${name} details.`, "info");
  };

  return (
    <div className="space-y-6 select-none" id="related-carousel-section">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-sans font-medium uppercase tracking-[0.2em] text-sm text-neutral-800 dark:text-neutral-200">
            Bespoke Relatabilities
          </h3>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">
            Explore more from this collection.
          </p>
        </div>

        {/* Sliders navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="p-2 border border-neutral-200 dark:border-neutral-800 rounded-full hover:border-neutral-900 dark:hover:border-neutral-200 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Previous Slide"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-2 border border-neutral-200 dark:border-neutral-800 rounded-full hover:border-neutral-900 dark:hover:border-neutral-200 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Next Slide"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Carousel List */}
      <div
        ref={carouselRef}
        className="flex gap-6 overflow-x-auto pb-4 no-scrollbar scroll-smooth cursor-grab active:cursor-grabbing snap-x snap-mandatory"
      >
        {items.map((item, idx) => (
          <motion.div
            key={item.id}
            whileHover={{ y: -4 }}
            className="flex-shrink-0 w-64 snap-start border border-neutral-150 dark:border-neutral-900 bg-white dark:bg-neutral-950/40 rounded-2xl overflow-hidden cursor-pointer"
            onClick={() => handleProductSelect(item.id, item.name)}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
          >
            {/* Visual thumbnail */}
            <div className="w-full aspect-[4/5] bg-neutral-100 dark:bg-neutral-900 overflow-hidden relative group">
              <img
                src={item.images.length ? item.images[0] : "/placeholder.svg"}
                alt={item.name}
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              {item.badge && (
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-mono tracking-widest uppercase bg-neutral-950/80 text-white border border-white/5 font-semibold">
                  {item.badge}
                </span>
              )}
            </div>

            {/* Meta details */}
            <div className="p-4 space-y-1.5 border-t border-neutral-150 dark:border-neutral-900">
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
          </motion.div>
        ))}
      </div>
    </div>
  );
};
