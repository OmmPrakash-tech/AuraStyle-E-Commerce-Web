import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../hooks/useStore';
import { useScrollPosition } from '../../hooks/useScrollPosition';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import { Search, ShoppingBag, Heart, Sparkles, Sun, Moon, Menu, X, User } from 'lucide-react';
import { CartDrawer } from './CartDrawer';
import { ConfettiEffect } from '../Common/ConfettiEffect';

export const Navbar: React.FC = () => {
  const {
    activePage,
    setActivePage,
    cart,
    wishlist,
    setSearchActive,
    isSearchActive,
  } = useStore();

  const scrollY = useScrollPosition();
  const { theme, toggleTheme } = useTheme();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const totalCartItems = cart.reduce((total, item) => total + item.quantity, 0);
  const isScrolled = scrollY > 20;

  const navItems = [
    { id: 'home', label: 'Salon' },
    { id: 'shop', label: 'Collections' },
    { id: 'stylist', label: 'AI Stylist', icon: <Sparkles className="w-3.5 h-3.5 inline mr-1 text-amber-500 animate-pulse" /> },
    { id: 'wishlist', label: 'Wishlist', badge: wishlist.length > 0 ? wishlist.length : undefined },
  ];

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 120 }}
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-500 border-b',
          isScrolled
            ? 'bg-white/80 dark:bg-[#050505]/75 backdrop-blur-3xl py-3 border-neutral-150/50 dark:border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.02)]'
            : 'bg-transparent py-6 border-transparent'
        )}
        id="navbar"
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          
          {/* Brand Logo with dynamic weight & scale */}
          <button
            onClick={() => setActivePage('home')}
            className="flex items-center space-x-2 cursor-pointer outline-none focus:ring-0"
          >
            <motion.span
              animate={{
                scale: isScrolled ? 0.95 : 1,
              }}
              className="font-serif italic text-2xl tracking-tighter transition-all duration-500 text-neutral-950 dark:text-white"
            >
              AuraStyle
            </motion.span>
          </button>

          {/* Nav Items (Desktop) with active underline sliding */}
          <div className="hidden md:flex items-center space-x-10">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id as any)}
                className="relative py-2 text-xs tracking-widest uppercase font-mono cursor-pointer outline-none transition-colors duration-300 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              >
                <span className="relative z-10 flex items-center">
                  {item.icon}
                  {item.label}
                  {item.badge !== undefined && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-bold font-sans">
                      {item.badge}
                    </span>
                  )}
                </span>
                {activePage === item.id && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-neutral-900 dark:bg-white rounded-full"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Control Actions (Right Side) */}
          <div className="flex items-center space-x-3 md:space-x-5">
            {/* AI Live Concierge Status Indicator Badge */}
            <div className="hidden lg:flex items-center bg-black/5 dark:bg-white/5 backdrop-blur-xl border border-neutral-200/50 dark:border-white/10 px-3.5 py-1.5 rounded-full select-none">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse mr-2" />
              <span className="text-[9px] uppercase tracking-widest font-mono font-bold text-neutral-700 dark:text-neutral-200">AI Live: Concierge</span>
            </div>

            {/* Search Icon expands trigger */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSearchActive(true)}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
              aria-label="Search Catalog"
            >
              <Search className="w-4 h-4 md:w-[18px] md:h-[18px] stroke-[1.8]" />
            </motion.button>

            {/* Dark Mode Theme Toggle */}
            <motion.button
              whileHover={{ scale: 1.05, rotate: 15 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleTheme}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
              aria-label="Toggle Theme Mode"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 md:w-[18px] md:h-[18px] stroke-[1.8]" />
              ) : (
                <Moon className="w-4 h-4 md:w-[18px] md:h-[18px] stroke-[1.8]" />
              )}
            </motion.button>

            {/* Cart Icon with scale bounce & spin on cart update */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
              aria-label="View Cart"
            >
              <ShoppingBag className="w-4 h-4 md:w-[18px] md:h-[18px] stroke-[1.8]" />
              <AnimatePresence>
                {totalCartItems > 0 && (
                  <motion.span
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 45 }}
                    key={totalCartItems}
                    transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                    className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 bg-amber-500 text-white dark:text-neutral-950 font-sans text-[10px] font-bold rounded-full flex items-center justify-center shadow-lg"
                  >
                    {totalCartItems}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {/* Account Profile Icon */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActivePage('profile')}
              className={cn(
                'p-2 rounded-full cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors',
                activePage === 'profile' ? 'text-neutral-900 dark:text-white bg-neutral-100 dark:bg-neutral-900' : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              )}
              aria-label="User Profile"
            >
              <User className="w-4 h-4 md:w-[18px] md:h-[18px] stroke-[1.8]" />
            </motion.button>

            {/* Mobile Hamburger Morphing Button */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 md:hidden text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
              aria-label="Toggle Mobile Menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 stroke-[1.8]" />
              ) : (
                <Menu className="w-5 h-5 stroke-[1.8]" />
              )}
            </motion.button>
          </div>
        </div>

        {/* Mobile Dropdown Menu with blur & scale entrance */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden border-t border-neutral-150 dark:border-neutral-900 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl overflow-hidden"
            >
              <div className="px-6 py-6 flex flex-col space-y-4">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActivePage(item.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={cn(
                      'py-2 text-left text-sm tracking-widest uppercase font-mono cursor-pointer',
                      activePage === item.id
                        ? 'text-neutral-900 dark:text-white font-semibold'
                        : 'text-neutral-500 dark:text-neutral-400'
                    )}
                  >
                    {item.icon}
                    {item.label}
                    {item.badge !== undefined && (
                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[9px] bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-bold font-sans">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Boutique Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onCheckoutSuccess={() => {
          setShowConfetti(true);
        }}
      />

      {/* Secure Checkout Gold Sparkles Confetti */}
      <ConfettiEffect active={showConfetti} onComplete={() => setShowConfetti(false)} />
    </>
  );
};
