import React from 'react';
import { motion } from 'motion/react';
import { useStore } from '../../hooks/useStore';
import { useMouseTracker } from '../../hooks/useMouseTracker';
import { Button } from '../Common/Button';
import { Sparkles, ArrowDown } from 'lucide-react';

export const HeroSection: React.FC = () => {
  const { setActivePage } = useStore();
  const mouse = useMouseTracker();

  // Character-by-character text reveal config
  const titleText = "Cognitive Couture";
  const letters = Array.from(titleText);

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.2,
      },
    },
  };

  const letterVariants = {
    hidden: { opacity: 0, y: 40, rotateX: 60 },
    visible: {
      opacity: 1,
      y: 0,
      rotateX: 0,
      transition: {
        type: 'spring',
        damping: 15,
        stiffness: 150,
      },
    },
  };

  // Parallax multipliers for 3 layers of depth
  const layer1X = mouse.percentageX * -10;
  const layer1Y = mouse.percentageY * -10;

  const layer2X = mouse.percentageX * -25;
  const layer2Y = mouse.percentageY * -25;

  const layer3X = mouse.percentageX * -45;
  const layer3Y = mouse.percentageY * -45;

  return (
    <section
      className="relative w-full min-h-screen flex items-center justify-center overflow-hidden bg-neutral-950 text-white pt-20 select-none"
      id="hero-section"
    >
      {/* 1. Deep Background Layer: Dynamic Gradient Mesh & Panning Asset */}
      <motion.div
        className="absolute inset-0 z-0 bg-neutral-950 scale-105"
        style={{
          x: layer1X,
          y: layer1Y,
        }}
      >
        {/* Animated luxury gradient meshes */}
        <div className="absolute inset-0 bg-radial-[circle_at_50%_120%] from-indigo-500/15 via-transparent to-transparent opacity-80" />
        <div className="absolute inset-0 bg-radial-[circle_at_20%_30%] from-purple-500/10 via-transparent to-transparent" />

        {/* Cinematic camera panning fashion image layer */}
        <motion.div
          animate={{
            scale: [1.02, 1.08, 1.02],
            x: [-10, 10, -10],
            y: [-5, 5, -5],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center mix-blend-luminosity opacity-25 filter blur-[1px]"
          referrerPolicy="no-referrer"
        />
      </motion.div>

      {/* 2. Middle Layer: Morphing Blobs and Atmospheric Fog */}
      <motion.div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          x: layer2X,
          y: layer2Y,
        }}
      >
        {/* Morphing SVG Shape 1 (Left Indigo/Purple Dust) */}
        <svg
          viewBox="0 0 200 200"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute left-[-5%] top-[10%] w-[500px] h-[500px] opacity-25 filter blur-3xl text-indigo-500 fill-current"
        >
          <motion.path
            animate={{
              d: [
                'M40,-58C52,-51,62,-37,66,-22C70,-7,68,9,62,24C56,39,46,53,32,60C18,67,0,67,-17,62C-34,57,-50,47,-59,32C-68,17,-70,-3,-65,-20C-60,-37,-48,-51,-34,-58C-20,-65,-10,-65,4,-62C18,-59,30,-64,40,-58Z',
                'M44,-64C56,-58,64,-44,69,-29C74,-14,76,2,71,16C66,30,54,42,41,51C28,60,14,66,-2,68C-18,70,-36,68,-49,59C-62,50,-70,34,-74,17C-78,0,-78,-18,-71,-32C-64,-46,-50,-56,-36,-62C-22,-68,-11,-70,2,-72C15,-74,28,-70,44,-64Z',
                'M40,-58C52,-51,62,-37,66,-22C70,-7,68,9,62,24C56,39,46,53,32,60C18,67,0,67,-17,62C-34,57,-50,47,-59,32C-68,17,-70,-3,-65,-20C-60,-37,-48,-51,-34,-58C-20,-65,-10,-65,4,-62C18,-59,30,-64,40,-58Z',
              ],
            }}
            transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>

        {/* Morphing SVG Shape 2 (Right Purple/Violet Dust) */}
        <svg
          viewBox="0 0 200 200"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute right-[-10%] bottom-[5%] w-[600px] h-[600px] opacity-20 filter blur-3xl text-purple-600 fill-current"
        >
          <motion.path
            animate={{
              d: [
                'M48,-65C62,-57,72,-42,76,-26C80,-10,78,7,72,22C66,37,56,50,43,60C30,70,15,77,-1,78C-17,79,-34,74,-47,64C-60,54,-69,39,-73,23C-77,7,-76,-10,-70,-25C-64,-40,-53,-53,-39,-61C-25,-69,-12,-72,2,-75C16,-78,30,-73,48,-65Z',
                'M38,-53C51,-44,64,-35,69,-22C74,-9,71,8,64,22C57,36,46,47,33,56C20,65,5,72,-10,71C-25,70,-40,61,-50,49C-60,37,-65,22,-68,6C-71,-10,-72,-27,-65,-40C-58,-53,-43,-62,-28,-67C-13,-72,2,-73,16,-68C30,-63,41,-62,38,-53Z',
                'M48,-65C62,-57,72,-42,76,-26C80,-10,78,7,72,22C66,37,56,50,43,60C30,70,15,77,-1,78C-17,79,-34,74,-47,64C-60,54,-69,39,-73,23C-77,7,-76,-10,-70,-25C-64,-40,-53,-53,-39,-61C-25,-69,-12,-72,2,-75C16,-78,30,-73,48,-65Z',
              ],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>

        {/* 3. Cinematic Lighting: Moving Light Rays (Ray Marching simulation) */}
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.05)_20%,transparent_50%,rgba(168,85,247,0.03)_60%,transparent_80%)] animate-pulse" style={{ animationDuration: '8s' }} />

        {/* Realistic Depth Fog Filters */}
        <div className="absolute bottom-0 left-0 right-0 h-[25vh] bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-transparent backdrop-blur-[1px]" />
      </motion.div>

      {/* 4. Foreground Interactive Layer (Content & Text Reveals) */}
      <motion.div
        className="relative z-20 max-w-5xl mx-auto px-6 md:px-12 text-center flex flex-col items-center justify-center space-y-8"
        style={{
          x: layer3X,
          y: layer3Y,
        }}
      >
        {/* Luxury pill badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-xl shadow-lg"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-neutral-300">
            AI-POWERED LUXURY CURATOR
          </span>
        </motion.div>

        {/* Multi-layer elastic Text Reveal Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          className="space-y-4"
        >
          <span className="text-[11px] uppercase tracking-[0.5em] text-indigo-400 font-bold block">
            Spring / Summer 2025
          </span>
          <h1 className="text-6xl sm:text-8xl md:text-9xl font-serif italic font-light leading-[0.85] tracking-tighter text-white">
            Cognitive<br />
            <span className="not-italic font-sans font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-300 uppercase">
              Couture
            </span>
          </h1>
        </motion.div>

        {/* Supporting subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.9, ease: 'easeOut' }}
          className="text-sm sm:text-lg max-w-xl text-neutral-300 font-sans tracking-wide leading-relaxed"
        >
          Where biological styling meets cognitive luxury. Create bespoke wardrobes, consult our AI fashion stylist, and configure curated garments in physical 3D fidelity.
        </motion.p>

        {/* Interactive CTA button with morphing shape & spring depth */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.1 }}
          className="pt-4 flex flex-col sm:flex-row gap-4 items-center"
        >
          <Button
            variant="primary"
            size="lg"
            glow
            onClick={() => setActivePage('shop')}
          >
            Explore Collections
          </Button>

          <Button
            variant="glass"
            size="lg"
            onClick={() => setActivePage('stylist')}
          >
            Consult AI Stylist
          </Button>
        </motion.div>

        {/* Continuous scroll-down indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0], y: [0, 8, 0] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 2,
          }}
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-1.5 cursor-pointer opacity-40 hover:opacity-100 transition-opacity"
          onClick={() => {
            const nextSec = document.getElementById('curation-showcase');
            if (nextSec) nextSec.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <span className="text-[10px] font-mono tracking-widest uppercase text-neutral-400">
            Scroll to Salon
          </span>
          <ArrowDown className="w-4 h-4 stroke-[1.5]" />
        </motion.div>
      </motion.div>
    </section>
  );
};
