import React, { useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../services/api";
import { normalizeProduct } from "../services/productService";
import { Product } from "../types";
import { Button } from "../components/Common/Button";
import { ProductCard } from "../components/Products/ProductCard";
export function Stylist({
  onQuickView,
}: {
  onQuickView: (p: Product) => void;
}) {
  const [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [messages, setMessages] = useState<
      { role: string; text: string; products?: Product[]; mode?: string }[]
    >([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length)
      end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);
  async function send(query: string) {
    if (busy || query.trim().length < 2) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", text: query }]);
    try {
      const { data } = await api.post("/stylist", { query });
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: data.text,
          products: data.products.map(normalizeProduct),
          mode: data.mode,
        },
      ]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: errorMessage(e) }]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-5xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-3">
        <p className="uppercase tracking-widest text-sm text-amber-500">
          Personal shopping
        </p>
        <h1 className="text-4xl md:text-5xl font-serif italic">
          Your AI stylist
        </h1>
        <p className="text-neutral-500 max-w-xl">
          Find pieces by occasion, color or budget. Recommendations use products
          currently available in our collection.
        </p>
      </header>
      {messages.length === 0 && (
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            "Find a black outfit under ₹3000",
            "Suggest something for summer",
            "Help me choose a casual college outfit",
          ].map((q) => (
            <button
              key={q}
              className="aura-panel text-left hover:border-amber-500"
              onClick={() => send(q)}
            >
              {q} ↗
            </button>
          ))}
        </div>
      )}
      <div className="space-y-6" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "ml-auto max-w-xl" : "w-full"}
          >
            <div className="aura-panel whitespace-pre-line">
              <p className="text-xs uppercase tracking-widest text-amber-500 mb-3">
                {m.role === "user"
                  ? "You"
                  : m.mode === "ollama"
                    ? "AuraStyle stylist"
                    : "AuraStyle catalog"}
              </p>
              {m.text}
            </div>
            {!!m.products?.length && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {m.products.map((p, j) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    index={j}
                    onQuickView={onQuickView}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <p role="status" className="animate-pulse">
            Finding pieces for your style…
          </p>
        )}
        <div ref={end} />
      </div>
      <form
        className="flex flex-col sm:flex-row gap-3 sticky bottom-4 p-3 rounded-2xl border border-neutral-500/30 bg-white/95 dark:bg-neutral-950/95 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          className="aura-input"
          aria-label="Ask your stylist"
          placeholder="Tell me your occasion, color or budget…"
          value={input}
          minLength={2}
          maxLength={1000}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
        />
        <Button type="submit" disabled={busy || input.trim().length < 2}>
          Send
        </Button>
      </form>
    </div>
  );
}
