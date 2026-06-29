import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Shield, Truck, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';

interface AccordionItemProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
}

const AccordionItem: React.FC<AccordionItemProps> = ({ title, icon, children, isOpen, onToggle }) => {
  return (
    <div className="border-b border-neutral-150 dark:border-neutral-900 last:border-none">
      <button
        type="button"
        onClick={onToggle}
        className="w-full py-4 flex items-center justify-between text-left text-sm font-sans font-medium uppercase tracking-wider text-neutral-900 dark:text-neutral-100 cursor-pointer outline-none hover:text-amber-500 dark:hover:text-amber-400 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="text-neutral-500">{icon}</div>
          <span>{title}</span>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="text-neutral-400"
        >
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-5 pt-1 text-xs md:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed font-sans space-y-2">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const SpecsAccordion: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="border border-neutral-150 dark:border-neutral-900 rounded-2xl bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md px-5 py-1">
      <AccordionItem
        title="Bespoke Tailoring & Finish"
        icon={<Sparkles className="w-4 h-4" />}
        isOpen={openIndex === 0}
        onToggle={() => toggle(0)}
      >
        <p>
          Every item in our collection is meticulously crafted in limited-run numbers inside our historic Italian and Japanese workshops. We prioritize ecological tracing: sourcing biological fibers, hand-rolled edges, and certified natural horn buttons.
        </p>
        <p className="pt-1.5 font-mono text-[10px] text-amber-500 uppercase tracking-widest">
          Traceability Code: AUR-MIL-822-IT
        </p>
      </AccordionItem>

      <AccordionItem
        title="White-Glove Shipping & Returns"
        icon={<Truck className="w-4 h-4" />}
        isOpen={openIndex === 1}
        onToggle={() => toggle(1)}
      >
        <p>
          We provide complimentary, insured express courier delivery for all purchases globally. Outfits arrive in custom humidity-controlled presentation boxes. We offer contactless exchange couriers within 14 days of acquisition to guarantee a flawless drape.
        </p>
      </AccordionItem>

      <AccordionItem
        title="Bespoke Care & Lifetime Service"
        icon={<Shield className="w-4 h-4" />}
        isOpen={openIndex === 2}
        onToggle={() => toggle(2)}
      >
        <p>
          Ownership of AuraStyle garments includes lifetime alterations and custom refitting, available at any of our physical boutique lounges worldwide. We provide annual restoration and fiber deep-care cleaning, fully complementary, to preserve structured shape.
        </p>
      </AccordionItem>
    </div>
  );
};
