import React, { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useStore } from '../hooks/useStore';
import { HeroSection } from '../components/Hero/HeroSection';
import { ProductGrid } from '../components/Products/ProductGrid';
import { Button } from '../components/Common/Button';
import { Sparkles, Calendar, Award, Scissors, ArrowRight } from 'lucide-react';

export const Home: React.FC<{ onQuickView: (product: any) => void }> = ({ onQuickView }) => {
  const { setActivePage, showToast } = useStore();

  // Premium Count-Up Stats
  const [stats, setStats] = useState({ artisans: 0, locations: 0, members: 0 });

  useEffect(() => {
    const timer = setTimeout(() => {
      setStats({ artisans: 142, locations: 8, members: 4200 });
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-24 pb-24" id="home-page">
      {/* 1. Cinematic Hero */}
      <HeroSection />

      {/* 2. Brand Manifesto Curation */}
      <section
        className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
        id="manifesto-section"
      >
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="space-y-6"
        >
          <span className="text-[11px] font-mono text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.3em] block font-semibold">
            MIND OF THE ATELIER
          </span>
          <h2 className="text-3xl md:text-5xl font-serif italic text-neutral-900 dark:text-white tracking-tight leading-tight">
            Curated Elegance, <span className="not-italic font-sans font-black tracking-normal uppercase bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">Tailored</span> via Intelligence.
          </h2>
          <p className="text-sm md:text-base text-neutral-500 dark:text-neutral-400 leading-relaxed font-light">
            At AuraStyle, we believe luxury is a deeply personal alignment of structure, materials, and motion. By blending centuries-old European craftsmanship with advanced neural shape metrics, we curate garments that drape with natural flow, complementing your unique silhouette and style pattern.
          </p>
          <div className="pt-2">
            <Button variant="secondary" onClick={() => setActivePage('shop')}>
              Examine Our Philosophy
            </Button>
          </div>
        </motion.div>

        {/* Floating parallax high-fashion photo block */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 shadow-2xl group"
        >
          <img
            src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80"
            alt="Editorial high fashion catalog"
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/40 via-transparent to-transparent" />
        </motion.div>
      </section>

      {/* 3. Awwwards-Grade Interactive Aesthetic Metric Panels */}
      <section
        className="bg-neutral-900 dark:bg-[#080808] text-white py-16 md:py-24 transition-colors duration-500 border-y border-neutral-800/80 dark:border-white/10"
        id="metrics-section"
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-3 gap-12 text-center md:text-left">
          
          <div className="space-y-4 border-b md:border-b-0 md:border-r border-neutral-800 pb-8 md:pb-0 md:pr-8">
            <Scissors className="w-6 h-6 text-indigo-400 mx-auto md:mx-0" />
            <div>
              <span className="text-4xl font-mono font-bold block bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">
                {stats.artisans > 0 ? stats.artisans : '—'}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-400 mt-2 block">
                Bespoke Guild Artisans
              </span>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Master tailors shaping natural fibers across Florence, Paris, and Kobe workshops.
            </p>
          </div>

          <div className="space-y-4 border-b md:border-b-0 md:border-r border-neutral-800 pb-8 md:pb-0 md:pr-8">
            <Calendar className="w-6 h-6 text-neutral-300 mx-auto md:mx-0" />
            <div>
              <span className="text-4xl font-mono font-bold block text-neutral-100">
                {stats.locations > 0 ? `${stats.locations} Physical` : '—'}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-400 mt-2 block">
                Boutique Salon Lounges
              </span>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Exquisite physical spaces for exclusive member fittings, concierge orders, and alterations.
            </p>
          </div>

          <div className="space-y-4">
            <Award className="w-6 h-6 text-purple-400 mx-auto md:mx-0 animate-pulse" />
            <div>
              <span className="text-4xl font-mono font-bold block bg-gradient-to-r from-purple-300 to-indigo-300 bg-clip-text text-transparent">
                {stats.members > 0 ? `${stats.members.toLocaleString()}+` : '—'}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-400 mt-2 block">
                Secured VIP Members
              </span>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              A global registry of fashion collectors accessing seasonal curations and personal styling counsel.
            </p>
          </div>

        </div>
      </section>

      {/* 4. Featured Collections Showcase */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 space-y-12" id="curation-showcase">
        <div className="text-center space-y-3">
          <span className="text-[11px] font-mono text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.3em] block font-semibold">
            SALON PREVIEW
          </span>
          <h2 className="text-3xl md:text-5xl font-serif italic text-neutral-900 dark:text-white tracking-tight">
            The Core Curation
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed font-light">
            Examine our signature seasonal garments. Experience perspective hover flips, detailing reviews, and modular dressing.
          </p>
        </div>

        {/* Featured Grid limits to 4 items */}
        <ProductGrid onQuickView={onQuickView} limit={4} />

        <div className="flex justify-center pt-6">
          <Button variant="primary" size="lg" onClick={() => setActivePage('shop')}>
            Examine Entire Salon
          </Button>
        </div>
      </section>

      {/* 5. Luxury Stylist AI invitation banner */}
      <section
        className="max-w-7xl mx-auto px-6 md:px-12"
        id="stylist-invitation"
      >
        <div className="relative rounded-[2rem] bg-neutral-900 dark:bg-[#080808] text-white p-8 md:p-16 overflow-hidden border border-neutral-800 dark:border-white/10 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
          {/* Subtle indigo/purple spotlight back glow */}
          <div className="absolute top-[-50%] left-[-20%] w-[350px] h-[350px] rounded-full bg-indigo-500/10 dark:bg-indigo-500/20 filter blur-3xl pointer-events-none" />
          <div className="absolute bottom-[-30%] right-[-10%] w-[350px] h-[350px] rounded-full bg-purple-500/10 dark:bg-purple-500/15 filter blur-3xl pointer-events-none" />

          <div className="space-y-4 md:max-w-lg relative z-10">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 text-[9px] font-mono uppercase tracking-[0.2em] w-fit font-semibold">
              <Sparkles className="w-3 h-3 animate-pulse text-indigo-400" />
              Cognitive Companion
            </div>
            <h3 className="text-2xl md:text-4xl font-serif italic tracking-tight text-white">
              Bespoke Styling Counsel, Available 24/7.
            </h3>
            <p className="text-xs md:text-sm text-neutral-400 leading-relaxed font-sans font-light">
              Connect your preferences to our server-side fashion strategist. Receive custom-themed outfit combinations, historical fit tracing, and answers to high-fashion guidelines.
            </p>
          </div>

          <div className="flex-shrink-0 relative z-10 w-full md:w-auto">
            <button
              onClick={() => {
                setActivePage('stylist');
                showToast('AI Fashion Stylist online.', 'info');
              }}
              className="w-full md:w-auto px-8 py-4 bg-white hover:bg-neutral-100 text-neutral-950 rounded-xl hover:rounded-[2rem] transition-all duration-500 text-xs font-mono font-bold uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              Consult AI Stylist
              <ArrowRight className="w-4 h-4 text-neutral-950" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
