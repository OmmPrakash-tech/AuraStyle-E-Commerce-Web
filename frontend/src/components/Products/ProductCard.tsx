import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Product } from '../../types';
import { useStore } from '../../hooks/useStore';
import { formatPrice } from '../../utils/format';
import { Heart, ShoppingBag, Eye, Star } from 'lucide-react';
import { cn } from '../../utils/cn';

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
  index: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView, index }) => {
  const { toggleWishlist, isWishlisted, addToCart, showToast } = useStore();
  const [isHovered, setIsHovered] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const wishlisted = isWishlisted(product.id);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 to 0.5
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setMousePos({ x: 0, y: 0 });
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
    showToast(
      wishlisted
        ? `${product.name} removed from your favorites.`
        : `${product.name} added to your favorites.`,
      'success'
    );
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1, product.sizes?.[0], product.colors?.[0]?.hex);
    showToast(`${product.name} placed in your dressing room.`, 'success');
  };

  // Badge bob animation
  const badgeBob = {
    animate: {
      y: [0, -6, 0],
      transition: {
        duration: 2.5,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
  };

  const BASE_URL = "http://127.0.0.1:5000";

const imageUrl =
  product.images && product.images.length > 0
    ? `${BASE_URL}/${product.images[0]}`
    : "/placeholder.png";

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{
        type: 'spring',
        stiffness: 100,
        damping: 18,
        delay: (index % 4) * 0.1, // staggered entries based on column index
      }}
      className="group relative w-full h-[450px] [perspective:1500px] select-none cursor-pointer"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={() => onQuickView(product)}
      id={`product-card-${product.id}`}
    >
      {/* 3D Perspective Card Flipper */}
      <div
        className={cn(
          'relative w-full h-full transition-transform duration-700 ease-out [transform-style:preserve-3d] select-none',
          isHovered && '[transform:rotateY(180deg)]'
        )}
      >
        
        {/* ================= CARD FRONT SIDE ================= */}
        <div className="absolute inset-0 w-full h-full [backface-visibility:hidden] bg-white dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-850 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_4px_24px_rgba(0,0,0,0.01)] group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.06)] dark:group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)] group-hover:border-neutral-300 dark:group-hover:border-neutral-750 transition-all duration-500">
          
          {/* Top image and floating actions */}
          <div className="relative w-full h-[320px] bg-neutral-50 dark:bg-neutral-950 overflow-hidden">
            {/* Image zoom + pan mouse tracking */}
            <motion.img
              src={imageUrl}
              alt={product.name}
              className="w-full h-full object-cover object-top transition-transform duration-500"
              style={{
                scale: isHovered ? 1.08 : 1,
                x: isHovered ? mousePos.x * 20 : 0,
                y: isHovered ? mousePos.y * 20 : 0,
              }}
              referrerPolicy="no-referrer"
            />

            {/* Float badge */}
            {product.badge && (
              <motion.div
                variants={badgeBob}
                animate="animate"
                className={cn(
                  'absolute top-4 left-4 px-3 py-1 rounded-full text-[9px] font-mono tracking-widest uppercase font-semibold text-white z-10',
                  product.badge === 'New' && 'bg-neutral-950/80 backdrop-blur-md border border-white/10',
                  product.badge === 'Trending' && 'bg-gradient-to-r from-indigo-500 to-purple-600 shadow-md',
                  product.badge === 'Limited' && 'bg-rose-600',
                  product.badge === 'Sale' && 'bg-emerald-600'
                )}
              >
                {product.badge}
              </motion.div>
            )}

            {/* Favorite toggle button with physics */}
            <motion.button
              whileTap={{ scale: 0.8 }}
              onClick={handleWishlistClick}
              className={cn(
                'absolute top-4 right-4 p-2.5 rounded-full backdrop-blur-md border z-10 shadow-md flex items-center justify-center transition-all duration-300',
                wishlisted
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-500'
                  : 'bg-white/70 border-white/20 text-neutral-600 dark:bg-neutral-950/70 dark:border-neutral-800 dark:text-neutral-300 hover:text-rose-500 hover:bg-rose-500/10 dark:hover:bg-rose-500/10'
              )}
            >
              <Heart className={cn('w-4 h-4', wishlisted ? 'fill-current' : '')} />
            </motion.button>

            {/* Hover sliding overlay Quick View trigger */}
            <div className="absolute inset-0 bg-neutral-950/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <motion.div
              animate={{
                y: isHovered ? 0 : 50,
                opacity: isHovered ? 1 : 0,
              }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="absolute bottom-4 inset-x-4 flex items-center justify-center gap-2 z-10 pointer-events-none"
            >
              <span className="flex items-center gap-2 bg-neutral-950/80 dark:bg-white/90 text-white dark:text-neutral-950 p-2.5 px-5 rounded-full text-xs font-mono uppercase tracking-widest border border-white/10 dark:border-white/20 backdrop-blur-md shadow-lg">
                <Eye className="w-3.5 h-3.5" />
                Quick View
              </span>
            </motion.div>
          </div>

          {/* Bottom metadata - Name & Price */}
          <div className="p-5 flex-1 flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                {product.brand}
              </span>
              <h3 className="text-sm font-sans font-medium text-neutral-900 dark:text-neutral-100 line-clamp-1">
                {product.name}
              </h3>
            </div>
            
            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-mono font-medium text-neutral-900 dark:text-white">
                {formatPrice(product.price)}
              </span>
              
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-indigo-500 fill-indigo-500" />
                <span className="text-[10px] font-mono text-neutral-500">{product.rating}</span>
              </div>
            </div>
          </div>

        </div>

        {/* ================= CARD BACK SIDE ================= */}
        <div className="absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] bg-neutral-900 dark:bg-[#080808] border border-neutral-800 dark:border-white/10 rounded-2xl overflow-hidden p-6 flex flex-col justify-between shadow-2xl">
          
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest block font-semibold">
                  {product.brand}
                </span>
                <h3 className="text-sm font-sans font-medium text-white line-clamp-1">
                  {product.name}
                </h3>
              </div>
              <span className="text-sm font-mono text-indigo-300 font-bold">
                {formatPrice(product.price)}
              </span>
            </div>

            {/* Specifications Details */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                Bespoke Specifications:
              </span>
              <ul className="space-y-1.5">
                {(product.details ?? []).slice(0, 3).map((detail, idx) => (
                  <li key={idx} className="text-xs text-neutral-300 font-sans flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500/80 mt-1.5 flex-shrink-0" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Sizes & Colors Swatches */}
            <div className="space-y-3 pt-2">
              {product.sizes && (
                <div>
                  <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block mb-1.5">
                    Available Sizes:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((s) => (
                      <span key={s} className="px-2 py-0.5 border border-neutral-800 rounded bg-neutral-900 text-[10px] font-mono text-neutral-300 uppercase">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {product.colors && (
                <div>
                  <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block mb-1.5">
                    Premium Finishes:
                  </span>
                  <div className="flex gap-2">
                    {product.colors.map((c) => (
                      <span
                        key={c.name}
                        className="w-4 h-4 rounded-full border border-neutral-700 block"
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick actions on back */}
          <div className="space-y-2 pt-4">
            <button
              onClick={handleAddToCart}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white transition-all duration-300 flex items-center justify-center gap-2 text-xs font-mono font-bold uppercase tracking-widest cursor-pointer shadow-lg hover:shadow-indigo-500/10"
            >
              <ShoppingBag className="w-4 h-4 text-white" />
              Add to Bag
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onQuickView(product); }}
              className="w-full py-2.5 rounded-xl border border-neutral-800 hover:border-neutral-500 text-neutral-300 hover:text-white transition-colors duration-300 text-xs font-mono uppercase tracking-widest"
            >
              Examine Detail
            </button>
          </div>

        </div>

      </div>
    </motion.div>
  );
};
