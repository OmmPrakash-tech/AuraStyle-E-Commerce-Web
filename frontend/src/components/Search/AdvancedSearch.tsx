import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../hooks/useStore';
import { Search, X, Mic, Image, CornerDownLeft, Sparkles, RefreshCw, Upload, ArrowRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export const AdvancedSearch: React.FC = () => {
  const {
    isSearchActive,
    setSearchActive,
    searchQuery,
    setSearchQuery,
    searchHistory,
    addSearchHistory,
    clearSearchHistory,
    setActivePage,
  } = useStore();

  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    { label: 'Virgin Wool Trench', category: 'Apparel' },
    { label: 'Stealth Magnesium Chrono', category: 'Accessories' },
    { label: 'Italian Calf Ankle Boot', category: 'Footwear' },
    { label: 'Spatial Smart Glasses', category: 'Tech' },
  ];

  // Voice Search frequency bar count
  const waveBars = Array.from({ length: 15 });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() && !uploadedImage) return;

    addSearchHistory(searchQuery || 'Visual Fashion Search');
    setSearchActive(false);
    setActivePage('shop');
  };

  const handleSuggestionClick = (label: string) => {
    setSearchQuery(label);
    addSearchHistory(label);
    setSearchActive(false);
    setActivePage('shop');
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setUploadedImage(event.target?.result as string);
          useStore.getState().showToast('Fashion image parsed successfully. Indexing embeddings...', 'info');
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const clearUploadedImage = () => {
    setUploadedImage(null);
  };

  return (
    <AnimatePresence>
      {isSearchActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] bg-neutral-950/80 backdrop-blur-2xl flex items-center justify-center p-4 md:p-12 select-none overflow-y-auto"
        >
          {/* Frosted glass backdrop card with grained texture */}
          <motion.div
            initial={{ scale: 0.95, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 30 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="w-full max-w-3xl bg-white/5 dark:bg-neutral-900/45 border border-white/10 rounded-3xl p-6 md:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl relative overflow-hidden"
          >
            {/* Grain background overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

            {/* Exit button */}
            <button
              onClick={() => setSearchActive(false)}
              className="absolute top-6 right-6 p-2 rounded-full border border-white/10 text-neutral-400 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Title */}
            <div className="mb-8">
              <h3 className="font-sans font-medium uppercase tracking-[0.2em] text-sm text-neutral-400 dark:text-neutral-500 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                Cognitive Search Engine
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-500 mt-1">
                Query by text, upload an image reference for visual style match, or speak your request.
              </p>
            </div>

            <form onSubmit={handleSearchSubmit} className="space-y-6">
              {/* Animated 3D Input focused field */}
              <motion.div
                animate={{
                  y: isFocused ? -4 : 0,
                  scale: isFocused ? 1.01 : 1,
                  boxShadow: isFocused ? '0 10px 30px rgba(0,0,0,0.2)' : 'none',
                }}
                className={cn(
                  'relative flex items-center border rounded-2xl bg-white/5 backdrop-blur-md transition-all duration-300 px-4 py-2.5',
                  isFocused ? 'border-amber-500/50' : 'border-white/10'
                )}
              >
                <motion.div
                  animate={{ rotate: isFocused ? 90 : 0 }}
                  className="text-neutral-400 p-1 mr-2"
                >
                  <Search className="w-5 h-5" />
                </motion.div>

                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Ask for 'silk gowns', 'tailored suits', or drop an image..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  className="flex-1 bg-transparent text-sm md:text-base font-sans text-neutral-100 placeholder-neutral-500 outline-none border-none py-1.5 focus:ring-0"
                />

                {/* Microphone & Image icons */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsListening(!isListening);
                      setSearchQuery(isListening ? '' : 'Listening to voice pattern...');
                    }}
                    className={cn(
                      'p-2 rounded-lg cursor-pointer hover:bg-white/10 transition-colors',
                      isListening ? 'text-amber-500 bg-amber-500/10' : 'text-neutral-400'
                    )}
                    title="Voice Search"
                  >
                    <Mic className="w-4.5 h-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.focus()}
                    className="p-2 rounded-lg cursor-pointer text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                    title="Image Search"
                  >
                    <Image className="w-4.5 h-4.5" />
                  </button>
                  <button
                    type="submit"
                    className="p-2 rounded-lg cursor-pointer bg-neutral-100 text-neutral-950 hover:bg-white transition-colors"
                  >
                    <CornerDownLeft className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>

              {/* Real-time Simulated Voice Waveform Animation */}
              <AnimatePresence>
                {isListening && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center justify-center space-x-1.5 py-4 bg-white/5 rounded-2xl border border-white/5"
                  >
                    {waveBars.map((_, i) => (
                      <motion.div
                        key={i}
                        animate={{
                          height: [12, Math.random() * 45 + 15, 12],
                        }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          repeatType: 'reverse',
                          delay: i * 0.04,
                        }}
                        className="w-1 bg-gradient-to-t from-amber-500 to-amber-300 rounded-full"
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Grid content split: Drop Zone & Suggestions / History */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Image Upload Drag-Drop Zone with particle overlay */}
                <div
                  ref={dropRef}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    'border border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 h-44',
                    isDragging ? 'border-amber-500 bg-amber-500/10' : 'border-white/10 hover:border-white/20 hover:bg-white/5',
                    uploadedImage && 'border-emerald-500 bg-emerald-500/5'
                  )}
                >
                  <input
                    type="file"
                    accept="image/*"
                    id="file-upload"
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          setUploadedImage(event.target?.result as string);
                          useStore.getState().showToast('Style image captured.', 'info');
                        };
                        reader.readAsDataURL(files[0]);
                      }
                    }}
                  />
                  <label htmlFor="file-upload" className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
                    {uploadedImage ? (
                      <div className="space-y-3 relative w-full h-full flex flex-col items-center justify-center p-3">
                        <img
                          src={uploadedImage}
                          alt="Visual search criteria"
                          className="w-16 h-20 object-cover rounded-lg border border-white/20 shadow-md"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); clearUploadedImage(); }}
                            className="text-[10px] font-mono uppercase bg-neutral-900 border border-white/10 px-2.5 py-1 rounded hover:bg-neutral-800 text-neutral-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <motion.div
                          animate={{ y: isDragging ? -5 : 0 }}
                          className="text-neutral-400 mb-2.5 p-3 bg-white/5 rounded-full"
                        >
                          <Upload className="w-5 h-5 text-neutral-400" />
                        </motion.div>
                        <span className="text-xs font-sans text-neutral-300 font-medium uppercase tracking-wider block">
                          Visual Reference Drop
                        </span>
                        <span className="text-[10px] text-neutral-500 block mt-1">
                          Drag fashion images here or click to browse
                        </span>
                      </>
                    )}
                  </label>
                </div>

                {/* Suggestions & Search History Panel */}
                <div className="flex flex-col justify-between space-y-4">
                  {/* Floating Suggestions with staggered delay */}
                  <div>
                    <h4 className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 mb-2.5">
                      Suggested Curations
                    </h4>
                    <div className="flex flex-col gap-2">
                      {suggestions.map((sug, index) => (
                        <motion.button
                          key={sug.label}
                          type="button"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.08 }}
                          onClick={() => handleSuggestionClick(sug.label)}
                          className="flex items-center justify-between p-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition-all text-left text-xs text-neutral-300 cursor-pointer group"
                        >
                          <span>{sug.label}</span>
                          <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider group-hover:text-amber-500 transition-colors">
                            {sug.category} →
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Search History Carousel with inertia/scroll */}
              {searchHistory.length > 0 && (
                <div className="pt-2 border-t border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                      Recent Queries
                    </h4>
                    <button
                      type="button"
                      onClick={clearSearchHistory}
                      className="text-[9px] font-mono uppercase text-neutral-500 hover:text-white transition-colors cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                  {/* Carousel list */}
                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar select-none cursor-grab active:cursor-grabbing">
                    {searchHistory.map((query) => (
                      <button
                        key={query}
                        type="button"
                        onClick={() => handleSuggestionClick(query)}
                        className="flex-shrink-0 px-3.5 py-1.5 rounded-full border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/15 transition-all text-[10px] font-mono text-neutral-300 uppercase tracking-wider flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-2.5 h-2.5 text-neutral-500" />
                        {query}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
