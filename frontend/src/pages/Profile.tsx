import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../hooks/useStore';
import { formatPrice } from '../utils/format';
import { useMouseTracker } from '../hooks/useMouseTracker';
import { Shield, Sparkles, Settings, CreditCard, ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '../components/Common/Button';

export const Profile: React.FC = () => {
  const { showToast } = useStore();
  const mouse = useMouseTracker();

  // User details
  const [user, setUser] = useState({
    name: 'Gavin Belson',
    email: 'concierge@gavinbelson.luxury',
    tier: 'Couture Elite',
    memberSince: 'October 2024',
    prefSize: 'M',
    prefFoot: '42',
    prefColor: 'Charcoal Noir',
  });

  const orders = [
    { id: 'ORD-9821', date: 'May 12, 2026', total: 1850, status: 'Delivered in presentation box', item: 'Architectural Wool Overcoat' },
    { id: 'ORD-7622', date: 'March 29, 2026', total: 420, status: 'Delivered', item: 'Curvature Aviator Sunglasses' },
  ];

  // 3D membership card tilt calculations
  const cardRotateX = mouse.percentageY * 15;
  const cardRotateY = mouse.percentageX * -15;

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Bespoke account settings synchronized.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20 space-y-12 select-none" id="profile-page">
      
      {/* Page Header */}
      <div className="text-center md:text-left space-y-3 pb-8 border-b border-neutral-150 dark:border-neutral-900/60">
        <span className="text-[10px] font-mono text-amber-500 uppercase tracking-[0.25em] block">
          MEMBERSHIP SERVICES
        </span>
        <h1 className="text-4xl md:text-6xl font-sans font-medium text-neutral-900 dark:text-white tracking-tight leading-none">
          Private Salon
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 dark:text-neutral-500 max-w-xl leading-relaxed">
          Manage your bespoke styling profile, track orders, adjust fit metrics, and examine your exclusive elite registry privileges.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        
        {/* LEFT COLUMN: 3D Membership Card & Stats */}
        <div className="lg:col-span-5 space-y-8 flex flex-col items-center lg:items-start">
          
          {/* 3D TILT EXCLUSIVE COUTURE CARD */}
          <div className="[perspective:1000px] w-full max-w-sm h-56 cursor-pointer">
            <motion.div
              style={{
                rotateX: cardRotateX,
                rotateY: cardRotateY,
              }}
              transition={{ type: 'spring', damping: 25, stiffness: 180 }}
              className="w-full h-full rounded-2xl p-6 bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900 border border-neutral-800 text-white relative overflow-hidden shadow-2xl flex flex-col justify-between"
            >
              {/* Highlight gold gleam following pointer */}
              <div
                className="absolute inset-0 pointer-events-none bg-radial-[circle_at_var(--x)_var(--y)] from-amber-500/10 via-transparent to-transparent opacity-80"
                style={{
                  // Approximation of cursor highlight using percent offsets
                  '--x': `${(mouse.percentageX + 1) * 50}%`,
                  '--y': `${(mouse.percentageY + 1) * 50}%`,
                } as any}
              />

              {/* Card top */}
              <div className="flex justify-between items-start z-10">
                <div className="space-y-1">
                  <h3 className="font-sans uppercase text-sm tracking-[0.3em] font-semibold">
                    AuraStyle
                  </h3>
                  <span className="text-[9px] font-mono text-amber-500 tracking-widest uppercase block">
                    Bespoke Guild Registry
                  </span>
                </div>
                <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
              </div>

              {/* Card middle */}
              <div className="z-10 pt-4">
                <span className="font-mono text-base tracking-[0.2em] uppercase text-neutral-400 block">
                  **** **** **** 1024
                </span>
              </div>

              {/* Card footer */}
              <div className="flex justify-between items-end z-10">
                <div>
                  <span className="text-[8px] font-mono uppercase text-neutral-500 block">
                    Member Name
                  </span>
                  <span className="text-xs font-sans font-medium uppercase tracking-wider text-neutral-200">
                    {user.name}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[8px] font-mono uppercase text-neutral-500 block">
                    Elite Tier
                  </span>
                  <span className="text-xs font-sans font-medium uppercase tracking-wider text-amber-400">
                    {user.tier}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* PRIVILEGES CHECKLIST */}
          <div className="w-full max-w-sm border border-neutral-150 dark:border-neutral-900 rounded-2xl p-5 bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md space-y-4">
            <h4 className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
              Elite Couture Privileges
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
              <li className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                <span>Complimentary Unlimited Boutique Alterations</span>
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>24/7 Priority Personal Fashion Assistant</span>
              </li>
              <li className="flex items-center gap-2">
                <CreditCard className="w-3.5 h-3.5 text-amber-500" />
                <span>Exclusive Pre-Release Access (30 days early)</span>
              </li>
            </ul>
          </div>

        </div>

        {/* RIGHT COLUMN: Style Profiler Settings & Orders */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* PROFILE METRICS SETTINGS FORM */}
          <div className="border border-neutral-150 dark:border-neutral-900 rounded-2xl p-6 md:p-8 bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-6 border-b border-neutral-150 dark:border-neutral-900 pb-3">
              <Settings className="w-4 h-4 text-neutral-500" />
              <h3 className="text-sm font-sans font-medium uppercase tracking-widest text-neutral-800 dark:text-neutral-200">
                Artisanal Profile Configurations
              </h3>
            </div>

            <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                  Full Name
                </label>
                <input
                  type="text"
                  value={user.name}
                  onChange={(e) => setUser({ ...user, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-neutral-200 dark:border-neutral-900 rounded-xl text-xs font-sans text-neutral-800 dark:text-neutral-200 bg-transparent outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                  Secured Email
                </label>
                <input
                  type="email"
                  value={user.email}
                  onChange={(e) => setUser({ ...user, email: e.target.value })}
                  className="w-full px-4 py-2.5 border border-neutral-200 dark:border-neutral-900 rounded-xl text-xs font-sans text-neutral-800 dark:text-neutral-200 bg-transparent outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                  Preferred Fit Metric
                </label>
                <select
                  value={user.prefSize}
                  onChange={(e) => setUser({ ...user, prefSize: e.target.value })}
                  className="w-full px-4 py-2.5 border border-neutral-200 dark:border-neutral-900 rounded-xl text-xs font-mono text-neutral-800 dark:text-neutral-200 bg-transparent dark:bg-neutral-950 outline-none focus:border-amber-500/50"
                >
                  <option value="XS">Extra Small (XS)</option>
                  <option value="S">Small (S)</option>
                  <option value="M">Medium (M)</option>
                  <option value="L">Large (L)</option>
                  <option value="XL">Extra Large (XL)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                  Preferred Footwear Size
                </label>
                <select
                  value={user.prefFoot}
                  onChange={(e) => setUser({ ...user, prefFoot: e.target.value })}
                  className="w-full px-4 py-2.5 border border-neutral-200 dark:border-neutral-900 rounded-xl text-xs font-mono text-neutral-800 dark:text-neutral-200 bg-transparent dark:bg-neutral-950 outline-none focus:border-amber-500/50"
                >
                  <option value="39">39 EU</option>
                  <option value="40">40 EU</option>
                  <option value="41">41 EU</option>
                  <option value="42">42 EU</option>
                  <option value="43">43 EU</option>
                  <option value="44">44 EU</option>
                </select>
              </div>

              <div className="md:col-span-2 pt-2">
                <Button variant="primary" type="submit" size="sm" className="w-full md:w-auto">
                  Synchronize Profile
                </Button>
              </div>
            </form>
          </div>

          {/* HISTORICAL ACQUISITIONS LIST */}
          <div className="border border-neutral-150 dark:border-neutral-900 rounded-2xl p-6 md:p-8 bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-6 border-b border-neutral-150 dark:border-neutral-900 pb-3">
              <ShoppingBag className="w-4 h-4 text-neutral-500" />
              <h3 className="text-sm font-sans font-medium uppercase tracking-widest text-neutral-800 dark:text-neutral-200">
                Historical Acquisitions
              </h3>
            </div>

            <div className="space-y-4">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-neutral-100 dark:border-neutral-900/60 bg-white/20 dark:bg-transparent hover:border-neutral-300 dark:hover:border-neutral-850 transition-colors gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-medium text-neutral-900 dark:text-white uppercase tracking-wider">
                        {ord.item}
                      </span>
                      <span className="text-[9px] font-mono text-neutral-400 bg-neutral-100 dark:bg-neutral-900 px-2 py-0.5 rounded">
                        {ord.id}
                      </span>
                    </div>
                    <div className="flex gap-4 text-[10px] text-neutral-500 mt-1">
                      <span>Order date: <strong>{ord.date}</strong></span>
                      <span>Status: <strong className="text-emerald-500">{ord.status}</strong></span>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-neutral-900 dark:text-white">
                    {formatPrice(ord.total)}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
