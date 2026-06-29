import React from 'react';
import { motion } from 'motion/react';
import { ProductGrid } from '../components/Products/ProductGrid';
import { useStore } from '../hooks/useStore';
import { Search, Sparkles } from 'lucide-react';

interface ProductsPageProps {
  onQuickView: (product: any) => void;
}

export const Products: React.FC<ProductsPageProps> = ({ onQuickView }) => {
  const { searchQuery, setSearchQuery } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20 space-y-12" id="products-page">
      
      {/* Editorial Page Header */}
      <div className="text-center md:text-left space-y-3 pb-8 border-b border-neutral-150 dark:border-white/10">
        <span className="text-[11px] font-mono text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.3em] block font-semibold">
          HAUTE COUTURE CATALOG
        </span>
        <h1 className="text-4xl md:text-6xl font-serif italic font-light text-neutral-900 dark:text-white tracking-tight leading-none">
          The Collections
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 dark:text-neutral-500 max-w-xl leading-relaxed font-light">
          Examine architectural silhouettes, technical accessories, and Italian leather finishes. Filter by category, seek recommendations, or review detailed 3D perspectives.
        </p>
      </div>

      {/* Embedded Search Input with Glassmorphism 2.0 style */}
      <div className="relative w-full max-w-md mx-auto md:mx-0 group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500/30 to-purple-500/30 dark:from-indigo-500/40 dark:to-purple-500/40 rounded-2xl blur-md opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
        <div className="relative flex items-center bg-white/60 dark:bg-black/40 backdrop-blur-3xl border border-neutral-200/50 dark:border-white/10 p-1.5 rounded-2xl">
          <div className="flex-1 flex items-center px-3.5">
            <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 mr-3" />
            <input
              type="text"
              placeholder="Filter salon (e.g. wool, suit, titanium)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none text-xs font-mono w-full text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 dark:placeholder-neutral-600"
            />
          </div>
          {searchQuery ? (
            <button
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 text-xs font-mono text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Clear
            </button>
          ) : (
            <div className="px-4 py-2 text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold select-none">
              Filter
            </div>
          )}
        </div>
      </div>

      {/* Main Masonry Grid */}
      <ProductGrid onQuickView={onQuickView} />

    </div>
  );
};
