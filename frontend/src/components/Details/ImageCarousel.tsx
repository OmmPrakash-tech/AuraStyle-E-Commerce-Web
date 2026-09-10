import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../../utils/cn";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ImageCarouselProps {
  images: string[];
}

export const ImageCarousel: React.FC<ImageCarouselProps> = ({ images }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });

  const next = () => {
    setActiveIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const prev = () => {
    setActiveIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const { left, top, width, height } =
      e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  return (
    <div
      className="flex flex-col md:flex-row gap-4 select-none"
      id="details-image-gallery"
    >
      {/* 1. Left Vertical Thumbnails on Desktop */}
      <div className="hidden md:flex flex-col gap-3 order-last md:order-first w-16 flex-shrink-0 max-h-[450px] overflow-y-auto no-scrollbar scroll-smooth snap-y">
        {images.map((img, index) => (
          <button
            key={img}
            onClick={() => setActiveIdx(index)}
            className={cn(
              "relative w-16 h-20 rounded-xl overflow-hidden border cursor-pointer snap-start flex-shrink-0 transition-all duration-300",
              activeIdx === index
                ? "border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.25)] ring-1 ring-amber-500/25"
                : "border-neutral-200 dark:border-neutral-900",
            )}
          >
            <img
              src={img}
              alt={`Spec thumb ${index + 1}`}
              className="w-full h-full object-cover object-top"
              referrerPolicy="no-referrer"
            />
          </button>
        ))}
      </div>

      {/* 2. Main Large Full-Width Image viewport */}
      <div className="flex-1 relative aspect-[4/5] rounded-3xl overflow-hidden bg-neutral-50 dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-900/60 shadow-[0_10px_40px_rgba(0,0,0,0.02)]">
        {/* Floating manual gallery flippers */}
        {images.length > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/70 hover:bg-white dark:bg-neutral-950/70 dark:hover:bg-neutral-950 border border-white/10 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 cursor-pointer transition-all z-20 hover:scale-105"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/70 hover:bg-white dark:bg-neutral-950/70 dark:hover:bg-neutral-950 border border-white/10 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 cursor-pointer transition-all z-20 hover:scale-105"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Dynamic Image with zoom panning and crossfade transition */}
        <div
          className="w-full h-full cursor-zoom-in relative overflow-hidden"
          onMouseEnter={() => setIsZoomed(true)}
          onMouseLeave={() => setIsZoomed(false)}
          onMouseMove={handleMouseMove}
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={activeIdx}
              src={images[activeIdx]}
              alt="Luxury Active Garment detail"
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="w-full h-full object-cover object-top origin-center pointer-events-none"
              style={
                isZoomed
                  ? {
                      transform: "scale(1.8)",
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    }
                  : undefined
              }
              referrerPolicy="no-referrer"
            />
          </AnimatePresence>
        </div>

        {/* Indicator dots for mobile */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-20 md:hidden bg-black/25 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/5">
            {images.map((_, index) => (
              <span
                key={index}
                className={cn(
                  "w-1.5 h-1.5 rounded-full transition-all duration-300",
                  activeIdx === index ? "w-4 bg-amber-500" : "bg-white/40",
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
