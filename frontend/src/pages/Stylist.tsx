import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../hooks/useStore';
import { Product } from '../types';
import { getProducts } from '../services/productService';
import { Sparkles, Send, Mic, HelpCircle, ArrowRight, ShoppingBag, Eye, Star } from 'lucide-react';
import { Button } from '../components/Common/Button';
import { cn } from '../utils/cn';
import { formatPrice } from '../utils/format';

export const Stylist: React.FC<{ onQuickView: (product: any) => void }> = ({ onQuickView }) => {
  const {
    stylistMessages,
    addStylistMessage,
    isStylistTyping,
    setIsStylistTyping,
    addToCart,
    showToast,
  } = useStore();

  const [input, setInput] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
  const fetchProducts = async () => {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (error) {
      console.error("Failed to load products", error);
    }
  };

  fetchProducts();
}, []);



  // Pre-configured luxury fashion query prompts
  const samplePrompts = [
    { text: 'Curate a look for a high-profile art gallery opening.', label: 'Art Gallery Opening' },
    { text: 'Recommend a winter look incorporating the Architectural Wool Overcoat.', label: 'Winter Coat Look' },
    { text: 'How should I style the Monolith Chronograph Watch?', label: 'Style the Chrono Watch' },
  ];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [stylistMessages, isStylistTyping]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsgId = Date.now().toString();
    const userMessage = {
      id: userMsgId,
      sender: 'user' as const,
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    addStylistMessage(userMessage);
    setInput('');
    setIsStylistTyping(true);

    try {
      // Build simple message history payload for server-side Gemini API
      const history = stylistMessages.map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text,
      }));
      history.push({ role: 'user', text: textToSend });

      const response = await fetch('/api/stylist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages: history }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch styling guidance');
      }

      const data = await response.json();
      const assistantText = data.text;

      // Scan response text for catalog product names to make recommendation links
      const recommendedIds: number[] = [];
      products.forEach((p) => {
        if (assistantText.toLowerCase().includes(p.name.toLowerCase())) {
          recommendedIds.push(p.id);
        }
      });

      const stylistMsgId = (Date.now() + 1).toString();
      addStylistMessage({
        id: stylistMsgId,
        sender: 'stylist' as const,
        text: assistantText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedProducts: recommendedIds.length > 0 ? recommendedIds : undefined,
      });

    } catch (err) {
      console.error('Styling error:', err);
      // Fallback response if API key is unconfigured or network failed
      const stylistMsgId = (Date.now() + 1).toString();
      addStylistMessage({
        id: stylistMsgId,
        sender: 'stylist' as const,
        text: `I apologize, our luxury styling network is currently operating offline. However, looking at your request, I highly recommend examining our flagship "Architectural Wool Overcoat" paired with the "Monolith Chronograph No. 8" and "Architectural Ankle Boot" for a perfect structured, modern profile.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedProducts: [1, 2, 7], // fallback product recommendation links!
      });
    } finally {
      setIsStylistTyping(false);
    }
  };

  const handleQuickAdd = (product: any, e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1, product.sizes?.[0], product.colors?.[0]?.hex);
    showToast(`${product.name} placed in your dressing room.`, 'success');
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 md:py-20 flex flex-col h-[85vh] select-none" id="stylist-page-container">
      
      {/* 1. Page Header */}
      <div className="flex-shrink-0 text-center md:text-left pb-6 border-b border-neutral-150 dark:border-white/10 mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="space-y-1.5">
          <span className="text-[11px] font-mono text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.3em] block font-semibold">
            PRIVATE CHAT SALON
          </span>
          <h1 className="text-3xl md:text-5xl font-serif italic font-light text-neutral-900 dark:text-white tracking-tight leading-none">
            Personal AI Stylist
          </h1>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 leading-relaxed max-w-md font-light">
            Consult our server-side cognitive stylist to coordinate premium outfits, compare sizing, or curate collections based on custom occasions.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-3.5 py-1.5 rounded-full text-[10px] font-mono text-indigo-400 uppercase tracking-wider font-semibold shadow-sm">
          <Sparkles className="w-3.5 h-3.5 animate-pulse text-indigo-400" />
          <span>Gemini Cognition Active</span>
        </div>
      </div>

      {/* 2. Main Chat Room Viewport */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-6 scroll-smooth pb-4">
        {stylistMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex flex-col max-w-[85%] md:max-w-[75%]',
              msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
            )}
          >
            {/* Bubble */}
            <div
              className={cn(
                'p-4 rounded-2xl text-xs md:text-sm font-sans leading-relaxed relative',
                msg.sender === 'user'
                  ? 'bg-neutral-900 text-neutral-100 dark:bg-white dark:text-neutral-950 rounded-tr-none'
                  : 'bg-neutral-50 dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-850/60 text-neutral-800 dark:text-neutral-250 rounded-tl-none'
              )}
            >
              {/* Stamp */}
              <span className="absolute bottom-1 right-2 text-[8px] font-mono opacity-40">
                {msg.timestamp}
              </span>
              <p className="pb-2.5 pr-8 whitespace-pre-line">{msg.text}</p>
            </div>

            {/* Smart Suggested Product Cards beneath Stylist bubble */}
            {msg.sender === 'stylist' && msg.suggestedProducts && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 w-full">
                {msg.suggestedProducts.map((pId) => {
                  const p = products.find((prod) => prod.id === pId);
                  if (!p) return null;
                  return (
                    <motion.div
                      key={p.id}
                      whileHover={{ y: -2 }}
                      onClick={() => onQuickView(p)}
                      className="flex gap-3 p-3 rounded-xl border border-neutral-150 dark:border-neutral-900 bg-white/60 dark:bg-neutral-950/40 backdrop-blur-md cursor-pointer justify-between items-center shadow-sm"
                    >
                      <div className="flex gap-3 items-center">
                        <img
                          src={
      p.images.length
        ? `http://127.0.0.1:5000/${p.images[0]}`
        : "/placeholder.png"
    }
                          alt={p.name}
                          className="w-10 h-12 rounded object-cover object-top"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h4 className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">{p.brand}</h4>
                          <h3 className="text-xs font-sans font-medium text-neutral-800 dark:text-white line-clamp-1">{p.name}</h3>
                          <span className="text-xs font-mono text-neutral-950 dark:text-neutral-300 block">{formatPrice(p.price)}</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => handleQuickAdd(p, e)}
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-850 text-neutral-500 hover:text-indigo-500 dark:hover:text-indigo-400 cursor-pointer transition-colors"
                          title="Add to dressing room"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator bubble */}
        {isStylistTyping && (
          <div className="flex flex-col items-start max-w-[60%] mr-auto">
            <div className="p-4 px-6 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-850 text-neutral-400 rounded-tl-none flex items-center gap-2">
              <span className="text-xs font-mono tracking-widest uppercase animate-pulse">AuraStyle formulating style patterns</span>
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* 3. Pre-configured Query Prompt Suggestions */}
      {stylistMessages.length === 1 && !isStylistTyping && (
        <div className="flex-shrink-0 py-3 flex gap-3 overflow-x-auto no-scrollbar">
          {samplePrompts.map((p) => (
            <button
              key={p.label}
              onClick={() => handleSendMessage(p.text)}
              className="flex-shrink-0 px-4 py-2 border border-neutral-200 dark:border-neutral-900 bg-white/40 dark:bg-neutral-950/20 rounded-full hover:border-neutral-900 dark:hover:border-neutral-100 text-[10px] font-mono uppercase tracking-wider text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer transition-all flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* 4. Chat Input form */}
      <div className="flex-shrink-0 pt-4 border-t border-neutral-150 dark:border-neutral-900/60 mt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex items-center gap-3 border border-neutral-200 dark:border-neutral-900 rounded-2xl p-2.5 bg-white/40 dark:bg-neutral-950/20 backdrop-blur-md"
        >
          <button
            type="button"
            className="p-2 text-neutral-400 hover:text-neutral-650 transition-colors cursor-pointer"
          >
            <Mic className="w-4.5 h-4.5" />
          </button>
          
          <input
            type="text"
            placeholder="Query your stylist (e.g. 'coordinate an elegant black look')..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isStylistTyping}
            className="flex-1 bg-transparent border-none text-xs md:text-sm font-sans text-neutral-900 dark:text-neutral-100 placeholder-neutral-450 dark:placeholder-neutral-600 outline-none focus:ring-0"
          />

          <button
            type="submit"
            disabled={!input.trim() || isStylistTyping}
            className="p-3.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950 transition-colors flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

    </div>
  );
};
