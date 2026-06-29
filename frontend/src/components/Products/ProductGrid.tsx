import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from '../../types';
import { getProducts } from '../../services/productService';
import { ProductCard } from './ProductCard';
import { useStore } from '../../hooks/useStore';
import { Search, Sparkles } from 'lucide-react';

interface ProductGridProps {
  onQuickView: (product: Product) => void;
  limit?: number;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ onQuickView, limit }) => {
  const { searchQuery, setSearchQuery } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [allProducts, setAllProducts] = useState<Product[]>([]);
const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const categories = ['All', 'Apparel', 'Accessories', 'Footwear', 'Tech'];

  // Simulate premium content loading
 useEffect(() => {
  const fetchProducts = async () => {
    try {
      setIsLoading(true);

      const data = await getProducts();

      setAllProducts(data);
      setFilteredProducts(data);

    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  fetchProducts();
}, []);

  // Handle Filtering & Searching
  useEffect(() => {
    let result = allProducts;

    if (selectedCategory !== 'All') {
      result = result.filter((p) => p.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (limit) {
      result = result.slice(0, limit);
    }

    setFilteredProducts(result);
  }, [selectedCategory, searchQuery, limit]);

  // Distribute items into columns for robust React-based Masonry
  const distributeToColumns = (items: Product[], cols: number) => {
    const columns: Product[][] = Array.from({ length: cols }, () => []);
    items.forEach((item, index) => {
      columns[index % cols].push(item);
    });
    return columns;
  };

  const columnsDesktop = distributeToColumns(filteredProducts, 4);
  const columnsTablet = distributeToColumns(filteredProducts, 2);

  return (
    <div className="space-y-10" id="product-grid-section">
      
      {/* Interactive Filtering Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-neutral-150 dark:border-neutral-900/60">
        
        {/* Category Swappers */}
        <div className="flex flex-wrap gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className="relative px-5 py-2 text-xs font-mono tracking-widest uppercase rounded-full cursor-pointer transition-all duration-300 outline-none"
            >
              <span className="relative z-10 transition-colors duration-300 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white font-medium">
                {cat}
              </span>
              {selectedCategory === cat && (
                <motion.div
                  layoutId="activeCategoryIndicator"
                  className="absolute inset-0 bg-neutral-900 dark:bg-neutral-100 rounded-full"
                  style={{
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                />
              )}
              {selectedCategory === cat && (
                <span className="relative z-10 text-white dark:text-neutral-900 font-bold">
                  {cat}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Searching Status Indicator */}
        {searchQuery && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-500 uppercase tracking-wider"
          >
            <Search className="w-3.5 h-3.5 animate-pulse" />
            <span>Filtering: &quot;{searchQuery}&quot;</span>
            <button
              onClick={() => setSearchQuery('')}
              className="ml-1 text-[10px] font-bold text-amber-500 hover:text-white hover:bg-amber-500 p-0.5 px-1.5 rounded-full transition-colors"
            >
              Clear
            </button>
          </motion.div>
        )}
      </div>

      {/* Grid Content */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          // SKELETON PLACEHOLDERS
          <motion.div
            key="loading-skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {Array.from({ length: limit || 8 }).map((_, index) => (
              <div
                key={index}
                className="w-full h-[450px] border border-neutral-150 dark:border-neutral-900 rounded-2xl p-5 flex flex-col justify-between overflow-hidden relative space-y-4 bg-white dark:bg-neutral-950"
              >
                <div className="w-full h-[300px] rounded-xl bg-neutral-100 dark:bg-neutral-900 animate-pulse relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
                </div>
                <div className="space-y-3 flex-1 flex flex-col justify-between pt-2">
                  <div className="space-y-2">
                    <div className="h-2.5 w-1/4 rounded bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
                    <div className="h-4 w-3/4 rounded bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-1/3 rounded bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
                    <div className="h-3 w-8 rounded bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        ) : filteredProducts.length === 0 ? (
          // EMPTY STATE ANIMATION
          <motion.div
            key="empty-state"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center py-24 flex flex-col items-center justify-center space-y-4 bg-neutral-50 dark:bg-neutral-950/20 rounded-3xl border border-neutral-100 dark:border-neutral-900/60 p-6"
          >
            <Search className="w-12 h-12 text-neutral-300 dark:text-neutral-850 stroke-[1.2] animate-bounce" />
            <div>
              <h3 className="text-sm font-sans font-medium uppercase tracking-widest text-neutral-850 dark:text-neutral-300">
                No matching garments located
              </h3>
              <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-2 max-w-sm mx-auto leading-relaxed">
                We couldn&apos;t find any records for &quot;{searchQuery}&quot; in our current {selectedCategory !== 'All' ? `${selectedCategory} ` : ''}salon. Try checking spelling or ask our Personal Stylist.
              </p>
            </div>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
              className="mt-2 text-xs font-mono uppercase tracking-widest border border-neutral-300 dark:border-neutral-800 rounded-md p-2.5 px-6 hover:border-neutral-900 dark:hover:border-neutral-100 transition-colors"
            >
              Reset Filters
            </button>
          </motion.div>
        ) : (
          // MASONRY CONTENT RENDER
          <div key="masonry-content">
            {/* Desktop Masonry (4 Columns) */}
            <div className="hidden xl:grid grid-cols-4 gap-6">
              {columnsDesktop.map((col, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-6">
                  {col.map((product, pIdx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onQuickView={onQuickView}
                      index={colIdx + pIdx * 4}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Tablet Masonry (2 Columns) */}
            <div className="hidden sm:grid xl:hidden grid-cols-2 gap-6">
              {columnsTablet.map((col, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-6">
                  {col.map((product, pIdx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onQuickView={onQuickView}
                      index={colIdx + pIdx * 2}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Mobile (Single Column) */}
            <div className="grid sm:hidden grid-cols-1 gap-6">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={onQuickView}
                  index={idx}
                />
              ))}
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
