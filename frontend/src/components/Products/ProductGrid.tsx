import React, { useEffect, useState } from "react";
import { Product } from "../../types";
import api, { errorMessage } from "../../services/api";
import { listProducts } from "../../services/productService";
import { useStore } from "../../hooks/useStore";
import { ProductCard } from "./ProductCard";
import { Button } from "../Common/Button";
import { ErrorNotice, Field } from "../Common/Commerce";
export function ProductGrid({
  onQuickView,
  limit,
}: {
  onQuickView: (product: Product) => void;
  limit?: number;
}) {
  const searchQuery = useStore((s) => s.searchQuery);
  const [category, setCategory] = useState(""),
    [categories, setCategories] = useState<string[]>([]),
    [sort, setSort] = useState("newest"),
    [min, setMin] = useState(""),
    [max, setMax] = useState(""),
    [stock, setStock] = useState(false),
    [page, setPage] = useState(1),
    [data, setData] = useState<{
      items: Product[];
      pages: number;
      total: number;
    }>({ items: [], pages: 0, total: 0 }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    api
      .get("/categories")
      .then((r) => setCategories(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [retry]);
  const signature = JSON.stringify([
    searchQuery,
    category,
    sort,
    min,
    max,
    stock,
  ]);
  useEffect(() => {
    setPage(1);
  }, [signature]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      listProducts(
        {
          q: searchQuery,
          category,
          sort,
          minPrice: min,
          maxPrice: max,
          inStock: stock,
          page,
          limit: limit || 24,
        },
        controller.signal,
      )
        .then(setData)
        .catch((e) => {
          if (!controller.signal.aborted) setError(errorMessage(e));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [signature, page, limit, retry]);
  return (
    <section id="product-grid-section" className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-neutral-500/20 pb-5">
        {["", ...categories].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            className={
              "rounded-full border px-4 py-2 text-sm " +
              (category === c
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "border-neutral-500/30")
            }
            onClick={() => setCategory(c)}
          >
            {c || "All"}
          </button>
        ))}
      </div>
      {!limit && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="text-sm">
            Sort by
            <select
              className="aura-input mt-2"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating">Highest rated</option>
              <option value="name">Name</option>
            </select>
          </label>
          <Field
            label="Minimum price (₹)"
            type="number"
            min={0}
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
          <Field
            label="Maximum price (₹)"
            type="number"
            min={0}
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
          <label className="flex gap-2 items-center text-sm">
            <input
              type="checkbox"
              checked={stock}
              onChange={(e) => setStock(e.target.checked)}
            />
            In stock only
          </label>
        </div>
      )}
      <ErrorNotice message={error} />
      {error && <Button onClick={() => setRetry(retry + 1)}>Retry</Button>}
      {loading ? (
        <div
          role="status"
          aria-label="Loading products"
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {Array.from({ length: limit || 4 }, (_, i) => (
            <div
              key={i}
              className="h-96 rounded-2xl bg-neutral-500/10 animate-pulse"
            />
          ))}
        </div>
      ) : !error && data.items.length === 0 ? (
        <div className="aura-panel text-center space-y-4">
          <h3 className="text-2xl font-serif">No products found</h3>
          <p>Try another search or adjust your filters.</p>
          <Button
            className="mx-auto"
            onClick={() => {
              setCategory("");
              setMin("");
              setMax("");
              setStock(false);
              useStore.getState().setSearchQuery("");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        !error && (
          <>
            <p className="text-sm text-neutral-500">{data.total} products</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {data.items.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  onQuickView={onQuickView}
                />
              ))}
            </div>
            {!limit && data.pages > 1 && (
              <div className="flex justify-center items-center gap-4">
                <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <span>
                  {page} / {data.pages}
                </span>
                <Button
                  disabled={page >= data.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )
      )}
    </section>
  );
}
