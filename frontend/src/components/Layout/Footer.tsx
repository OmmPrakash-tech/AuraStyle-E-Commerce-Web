import React from 'react';
import { useStore } from '../../hooks/useStore';
import { ArrowUpRight } from 'lucide-react';

export const Footer: React.FC = () => {
  const { setActivePage } = useStore();

  const links = [
    { label: 'Salon', page: 'home' },
    { label: 'Collections', page: 'shop' },
    { label: 'Personal AI Stylist', page: 'stylist' },
    { label: 'Favorites', page: 'wishlist' },
  ];

  return (
    <footer
      className="bg-neutral-50 dark:bg-neutral-950/40 border-t border-neutral-150 dark:border-neutral-900/60 transition-colors duration-500"
      id="footer"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-8">
          {/* Brand block */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="font-sans font-medium uppercase tracking-[0.3em] text-lg text-neutral-900 dark:text-white">
              AuraStyle
            </h3>
            <p className="text-xs text-neutral-400 dark:text-neutral-500 max-w-sm font-sans leading-relaxed">
              Curating high-fashion collections through next-generation cognitive styling and immersive sensory motion. Experience true bespoke luxury online.
            </p>
          </div>

          {/* Directory navigation */}
          <div className="space-y-4">
            <h4 className="font-mono text-xs uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
              Navigation
            </h4>
            <ul className="space-y-2.5">
              {links.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => setActivePage(link.page as any)}
                    className="text-xs font-sans text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white flex items-center gap-1 group cursor-pointer transition-colors duration-200"
                  >
                    {link.label}
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact block */}
          <div className="space-y-4">
            <h4 className="font-mono text-xs uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
              Address & Contact
            </h4>
            <ul className="space-y-2 text-xs font-sans text-neutral-600 dark:text-neutral-400 leading-relaxed">
              <li>AuraStyle S.p.A.</li>
              <li>Via della Spiga, 14, Milan</li>
              <li className="pt-2 font-mono hover:text-neutral-950 dark:hover:text-white transition-colors">
                concierge@aurastyle.com
              </li>
              <li className="font-mono">+39 02 8765 4321</li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright detail */}
        <div className="mt-16 md:mt-24 pt-8 border-t border-neutral-150 dark:border-neutral-900/60 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
            © 2026 AuraStyle. All Rights Reserved.
          </p>
          <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500 flex items-center gap-1">
            Bespoke Fashion Technology
          </p>
        </div>
      </div>
    </footer>
  );
};
