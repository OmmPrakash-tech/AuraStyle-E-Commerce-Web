import React from 'react';
import { motion } from 'motion/react';
import { useStore } from '../hooks/useStore';
import { formatPrice } from '../utils/format';
import { TrendingUp, BarChart3, Users, LayoutList, Server, Compass, MapPin } from 'lucide-react';

export const Admin: React.FC = () => {
  const stats = [
    { label: 'Couture Valuation', value: '$1,284,500', icon: <TrendingUp className="w-5 h-5 text-emerald-500" />, desc: '+14% quarterly increase' },
    { label: 'Active Styling Queues', value: '42 client patterns', icon: <Compass className="w-5 h-5 text-amber-500 animate-pulse" />, desc: 'Average queue latency: 2s' },
    { label: 'Private VIP Registry', value: '1,420 members', icon: <Users className="w-5 h-5 text-neutral-400" />, desc: 'Exclusive couture elite Tier' },
  ];

  const inventory = [
    { item: 'Architectural Wool Overcoat', stock: '24 units available', studio: 'Florence Atelier', limitCode: 'LTD-001' },
    { item: 'Monolith Chronograph No. 8', stock: '4 units available', studio: 'Kobe Workshop', limitCode: 'LTD-008' },
    { item: 'Bespoke Gray Linen Suit', stock: '12 units available', studio: 'Paris Studio', limitCode: 'LTD-003' },
    { item: 'Liquid Silk Slip Gown', stock: '8 units available', studio: 'Florence Atelier', limitCode: 'LTD-011' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20 space-y-12 select-none" id="admin-page">
      
      {/* Page Header */}
      <div className="text-center md:text-left space-y-3 pb-8 border-b border-neutral-150 dark:border-neutral-900/60">
        <span className="text-[10px] font-mono text-amber-500 uppercase tracking-[0.25em] block">
          SALON MANAGEMENT CONSOLE
        </span>
        <h1 className="text-4xl md:text-6xl font-sans font-medium text-neutral-900 dark:text-white tracking-tight leading-none">
          Atelier Board
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 dark:text-neutral-500 max-w-xl leading-relaxed">
          Monitor limited inventory runs, review real-time client styling engagement metrics, and verify workshop outputs across global ateliers.
        </p>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="border border-neutral-150 dark:border-neutral-900 rounded-2xl p-6 bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md flex flex-col justify-between h-40"
          >
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                {item.label}
              </span>
              <div className="p-2 bg-neutral-100 dark:bg-neutral-900 rounded-lg">{item.icon}</div>
            </div>
            <div>
              <span className="text-2xl md:text-3xl font-mono font-bold text-neutral-900 dark:text-white block mt-2">
                {item.value}
              </span>
              <span className="text-[10px] text-neutral-500 block mt-1">
                {item.desc}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Inventory & Atelier Allocation Table */}
      <div className="border border-neutral-150 dark:border-neutral-900 rounded-2xl p-6 md:p-8 bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md">
        <div className="flex items-center gap-2 mb-6 border-b border-neutral-150 dark:border-neutral-900 pb-3">
          <LayoutList className="w-4 h-4 text-neutral-400" />
          <h3 className="text-sm font-sans font-medium uppercase tracking-widest text-neutral-850 dark:text-neutral-200">
            Limited Curation Allocations
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-900 text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                <th className="pb-3 font-semibold">Garment Spec</th>
                <th className="pb-3 font-semibold">Registry Code</th>
                <th className="pb-3 font-semibold">Bespoke Studio</th>
                <th className="pb-3 font-semibold text-right">Curation Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {inventory.map((row) => (
                <tr key={row.item} className="text-xs text-neutral-600 dark:text-neutral-400 font-sans hover:bg-neutral-50/50 dark:hover:bg-neutral-900/10">
                  <td className="py-4 font-medium text-neutral-900 dark:text-neutral-200">{row.item}</td>
                  <td className="py-4 font-mono">{row.limitCode}</td>
                  <td className="py-4 flex items-center gap-1.5 text-neutral-500">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                    {row.studio}
                  </td>
                  <td className="py-4 text-right font-mono font-medium text-neutral-900 dark:text-white">{row.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
