import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../hooks/useStore';
import { getProducts } from '../services/productService';
import { formatPrice } from '../utils/format';
import { ImageCarousel } from '../components/Details/ImageCarousel';
import { Product3DViewer } from '../components/Details/Product3DViewer';
import { SpecsAccordion } from '../components/Details/SpecsAccordion';
import { RelatedCarousel } from '../components/Details/RelatedCarousel';
import { Button } from '../components/Common/Button';
import { ShoppingBag, Heart, Star, Sparkles, HelpCircle } from 'lucide-react';
import { Product } from '../types';

export const ProductDetails: React.FC = () => {
  const { activeProductId, addToCart, toggleWishlist, isWishlisted, showToast } = useStore();

const [products, setProducts] = useState<Product[]>([]);

useEffect(() => {
  const fetchProducts = async () => {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    }
  };

  fetchProducts();
}, []);

const product =
  products.find((p) => p.id === activeProductId) ||
  products[0];

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'details' | '3d'>('details');

  if (products.length === 0) {
  return (
    <div className="flex justify-center items-center h-screen">
      Loading...
    </div>
  );
  }

  const wishlisted = isWishlisted(product.id);

  useEffect(() => {
    // Reset selections on product change
    setSelectedSize(product.sizes?.[0] || '');
    setSelectedColor(product.colors?.[0]?.hex || '');
    setActiveTab('details');
  }, [product]);

  const handleAddToCart = () => {
    addToCart(product, 1, selectedSize, selectedColor);
    showToast(`${product.name} placed in your dressing room.`, 'success');
  };

  const handleWishlistClick = () => {
    toggleWishlist(product);
    showToast(
      wishlisted
        ? `${product.name} removed from favorites.`
        : `${product.name} added to favorites.`,
      'success'
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20 space-y-16" id="product-details-page">
      
      {/* 2-Column Specs Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        
        {/* LEFT COLUMN: Gallery OR 3D WebGL Configurator (Responsive Tabs) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Swapper Tabs */}
          <div className="flex border-b border-neutral-150 dark:border-neutral-900 pb-2 gap-6">
            <button
              onClick={() => setActiveTab('details')}
              className={`pb-2 text-xs font-mono tracking-widest uppercase cursor-pointer outline-none transition-all ${
                activeTab === 'details'
                  ? 'text-neutral-900 dark:text-white border-b-2 border-neutral-900 dark:border-white font-semibold'
                  : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              Photographic Studio
            </button>
            
            {product.is3DAvailable && (
              <button
                onClick={() => setActiveTab('3d')}
                className={`pb-2 text-xs font-mono tracking-widest uppercase cursor-pointer outline-none transition-all flex items-center gap-1.5 ${
                  activeTab === '3d'
                    ? 'text-neutral-900 dark:text-white border-b-2 border-neutral-900 dark:border-white font-semibold'
                    : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                Interactive 3D Configurator
              </button>
            )}
          </div>

          <div className="relative">
            {activeTab === 'details' ? (
              <ImageCarousel images={product.images} />
            ) : (
              <Product3DViewer product={product} />
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Buying specifications & Accordions */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Main info block */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-mono text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block font-semibold">
                {product.brand}
              </span>
              <h1 className="text-3xl md:text-4xl font-serif italic font-light text-neutral-900 dark:text-white tracking-tight leading-tight">
                {product.name}
              </h1>
            </div>

            <div className="flex items-center gap-6 border-y border-neutral-150 dark:border-white/10 py-3.5">
              <span className="text-2xl font-mono text-neutral-900 dark:text-white font-bold">
                {formatPrice(product.price)}
              </span>
              
              <div className="flex items-center gap-1.5">
                <div className="flex items-center">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.floor(product.rating)
                          ? 'text-indigo-500 fill-indigo-500'
                          : 'text-neutral-200 dark:text-neutral-850'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-mono text-neutral-500">
                  {product.rating} ({product.reviewCount} concierge records)
                </span>
              </div>
            </div>

            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Sizing selection */}
          {product.sizes && (
            <div className="space-y-3">
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                  Select Size Selection
                </span>
                <span className="text-[10px] font-mono text-neutral-500 hover:text-white transition-colors cursor-pointer underline flex items-center gap-1">
                  <HelpCircle className="w-3 h-3" />
                  Sizing Guide
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`px-4.5 py-2.5 border rounded-xl text-xs font-mono transition-all cursor-pointer ${
                      selectedSize === s
                        ? 'bg-neutral-950 text-white border-transparent dark:bg-white dark:text-neutral-950 shadow-md font-bold'
                        : 'border-neutral-200 text-neutral-600 dark:border-neutral-850 dark:text-neutral-450 hover:border-neutral-400 dark:hover:border-neutral-500 bg-white/20 dark:bg-transparent'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Finish Selection */}
          {product.colors && (
            <div className="space-y-3">
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                Select Premium Finish
              </span>
              <div className="flex gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedColor(c.hex)}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all cursor-pointer relative ${
                      selectedColor === c.hex
                        ? 'border-neutral-950 dark:border-white ring-2 ring-indigo-500/40 shadow'
                        : 'border-neutral-200 dark:border-neutral-850'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  >
                    {selectedColor === c.hex && (
                      <span className={`w-1.5 h-1.5 rounded-full ${c.hex === '#F5F5DC' || c.hex === '#F3E5AB' ? 'bg-neutral-900' : 'bg-white'}`} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions buying row */}
          <div className="flex gap-4 pt-4 border-t border-neutral-150 dark:border-neutral-900">
            <Button
              variant="primary"
              className="flex-1"
              size="lg"
              glow
              onClick={handleAddToCart}
            >
              <ShoppingBag className="w-4.5 h-4.5 mr-2" />
              Add to Dressing Room
            </Button>

            <button
              onClick={handleWishlistClick}
              className={`p-4 rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                wishlisted
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-500'
                  : 'bg-white border-neutral-200 text-neutral-600 hover:text-rose-500 hover:bg-rose-500/10 dark:bg-transparent dark:border-neutral-850 dark:text-neutral-400 dark:hover:bg-rose-500/10'
              }`}
              aria-label="Add to Wishlist"
            >
              <Heart className={`w-5 h-5 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Collapsible specifications accordion */}
          <SpecsAccordion />

        </div>
      </div>

      {/* Related Products horizontal block */}
      <RelatedCarousel currentProduct={product} />

    </div>
  );
};
