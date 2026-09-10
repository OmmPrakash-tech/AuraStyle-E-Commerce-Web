import React from "react";
import { useStore } from "../../hooks/useStore";
import { Button } from "../Common/Button";
import { useDialog } from "../../hooks/useDialog";
export function AdvancedSearch() {
  const {
    isSearchActive,
    setSearchActive,
    searchQuery,
    setSearchQuery,
    searchHistory,
    addSearchHistory,
    clearSearchHistory,
    setActivePage,
  } = useStore();
  const dialog = useDialog(isSearchActive, () => setSearchActive(false));
  if (!isSearchActive) return null;
  function search(value: string) {
    setSearchQuery(value);
    addSearchHistory(value);
    setSearchActive(false);
    setActivePage("shop");
  }
  return (
    <div
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-xl flex items-center justify-center p-4"
      onClick={() => setSearchActive(false)}
    >
      <section
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Search collection"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-neutral-950 p-6 md:p-10 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between gap-4">
          <h2 className="text-3xl font-serif italic">Find your next piece</h2>
          <button
            onClick={() => setSearchActive(false)}
            aria-label="Close search"
          >
            ✕
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search(searchQuery);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            aria-label="Search products"
            className="aura-input"
            value={searchQuery}
            maxLength={200}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, brands or materials"
          />
          <Button type="submit">Search</Button>
        </form>
        {searchHistory.length > 0 && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>Recent searches</span>
              <button onClick={clearSearchHistory}>Clear history</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {searchHistory.map((q) => (
                <button
                  key={q}
                  className="border border-neutral-500/30 rounded-full px-4 py-2 text-sm"
                  onClick={() => search(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          className="text-sm underline"
          onClick={() => {
            setSearchActive(false);
            setActivePage("stylist");
          }}
        >
          Need outfit ideas? Ask the AI stylist
        </button>
      </section>
    </div>
  );
}
