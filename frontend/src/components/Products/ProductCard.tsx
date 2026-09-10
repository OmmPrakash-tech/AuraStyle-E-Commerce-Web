import React from "react";
import { motion } from "motion/react";
import { Heart, Eye, ShoppingBag } from "lucide-react";
import { Product } from "../../types";
import { useStore } from "../../hooks/useStore";
import { formatPrice } from "../../utils/format";
export function ProductCard({
  product,
  onQuickView,
  index,
}: {
  product: Product;
  onQuickView: (p: Product) => void;
  index: number;
}) {
  const { toggleWishlist, isWishlisted, setActiveProductId, setActivePage } =
    useStore();
  const wished = isWishlisted(product.id);
  function details() {
    setActiveProductId(product.id);
    setActivePage("details");
  }
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: (index % 4) * 0.04 }}
      className="group rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-500/20"
      id={`product-card-${product.id}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100 dark:bg-neutral-950">
        <button
          className="w-full h-full"
          onClick={details}
          aria-label={`View ${product.name}`}
        >
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/placeholder.svg";
            }}
          />
        </button>
        {product.badge && (
          <span className="absolute left-3 top-3 px-3 py-1 text-xs rounded-full bg-neutral-950 text-white">
            {product.badge}
          </span>
        )}
        <button
          className="absolute right-3 top-3 rounded-full p-3 bg-white/90 text-neutral-900"
          onClick={() => toggleWishlist(product)}
          aria-label={`${wished ? "Remove from" : "Add to"} wishlist`}
          aria-pressed={wished}
        >
          <Heart
            size={18}
            className={wished ? "fill-rose-500 text-rose-500" : ""}
          />
        </button>
      </div>
      <div className="p-5 space-y-3">
        <p className="text-xs uppercase tracking-widest text-neutral-500">
          {product.brand}
        </p>
        <button
          className="text-left font-medium leading-snug"
          onClick={details}
        >
          {product.name}
        </button>
        <div className="flex justify-between gap-2">
          <span>{formatPrice(product.price)}</span>
          <span className="text-sm text-neutral-500">
            {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
          </span>
        </div>
        {product.reviewCount > 0 && (
          <p className="text-sm text-neutral-500">
            ★ {product.rating} · {product.reviewCount} reviews
          </p>
        )}
        <button
          className="flex w-full items-center justify-center gap-2 border border-neutral-500/30 rounded-lg p-3 text-sm hover:border-amber-500"
          onClick={() => onQuickView(product)}
        >
          <Eye size={16} />
          Quick view
        </button>
      </div>
    </motion.article>
  );
}
