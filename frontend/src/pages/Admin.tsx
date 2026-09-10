import React, { useEffect, useState, useRef } from "react";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useStore } from "../hooks/useStore";
import { AccountGate } from "./Profile";
import { Product, Order, User } from "../types";
import { Button } from "../components/Common/Button";
import { Field, ErrorNotice, OrderCard } from "../components/Common/Commerce";
import { formatPrice } from "../utils/format";
const blank = {
  name: "",
  brand: "AuraStyle",
  category: "Apparel",
  price: 0,
  stock: 0,
  description: "",
  images: [],
  sizes: [],
  colors: [],
  details: [],
  active: true,
} as Partial<Product>;
function ProductEditor({
  product,
  onSaved,
  onCancel,
}: {
  product: Partial<Product>;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(product),
    [images, setImages] = useState((product.images || []).join("\n")),
    [sizes, setSizes] = useState((product.sizes || []).join(", ")),
    [colors, setColors] = useState(
      (product.colors || []).map((c) => c.name + ":" + c.hex).join(", "),
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = {
        ...value,
        images: images
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean),
        sizes: sizes
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
        colors: colors
          .split(",")
          .filter((v) => v.trim())
          .map((v) => {
            const [name, hex] = v.trim().split(":");
            return { name: name.trim(), hex: hex?.trim() };
          }),
      };
      await api.request({
        method: product.id ? "put" : "post",
        url: product.id ? `/products/${product.id}` : "/products",
        data,
      });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const data = new FormData();
      data.append("image", file);
      const r = await api.post("/uploads", data);
      setImages((i) => (i ? i + "\n" : "") + r.data.url);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="aura-panel space-y-5">
      <h2 className="text-2xl font-serif">
        {product.id ? "Edit product" : "Add product"}
      </h2>
      <ErrorNotice message={error} />
      <div className="grid sm:grid-cols-2 gap-4">
        {(["name", "brand", "category"] as const).map((k) => (
          <Field
            key={k}
            label={k[0].toUpperCase() + k.slice(1)}
            value={value[k] || ""}
            required
            maxLength={k === "name" ? 200 : 100}
            onChange={(e) => setValue({ ...value, [k]: e.target.value })}
          />
        ))}
        <Field
          label="Price (INR)"
          type="number"
          min={0}
          max={99999999}
          step="0.01"
          value={value.price}
          required
          onChange={(e) =>
            setValue({ ...value, price: Number(e.target.value) })
          }
        />
        <Field
          label="Available stock (all variants)"
          type="number"
          min={0}
          step="1"
          max={100000}
          value={value.stock}
          required
          onChange={(e) =>
            setValue({ ...value, stock: Number(e.target.value) })
          }
        />
        <Field
          label="Sizes (comma separated)"
          value={sizes}
          onChange={(e) => setSizes(e.target.value)}
        />
        <Field
          label="Colors (name:#hex, comma separated)"
          value={colors}
          onChange={(e) => setColors(e.target.value)}
        />
      </div>
      <label className="block space-y-2">
        Description
        <textarea
          className="aura-input"
          rows={4}
          maxLength={5000}
          value={value.description || ""}
          required
          onChange={(e) => setValue({ ...value, description: e.target.value })}
        />
      </label>
      <label className="block space-y-2">
        Images (one HTTPS URL or uploaded path per line)
        <textarea
          className="aura-input"
          rows={3}
          value={images}
          required
          onChange={(e) => setImages(e.target.value)}
        />
      </label>
      <Field
        label="Upload product image"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={busy}
        onChange={(e) => upload(e.target.files?.[0])}
      />
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={value.active}
          onChange={(e) => setValue({ ...value, active: e.target.checked })}
        />
        Visible in storefront
      </label>
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save product"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
function Board() {
  const user = useAuth((s) => s.user);
  const [tab, setTab] = useState("products"),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [rows, setRows] = useState<any[]>([]),
    [stats, setStats] = useState<any>(null),
    [edit, setEdit] = useState<Partial<Product> | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const showToast = useStore((s) => s.showToast);
  const requestId = useRef(0);
  async function load() {
    const id = ++requestId.current;
    setBusy(true);
    setError("");
    try {
      const [data, dashboard] = await Promise.all([
        api.get("/admin/" + tab, { params: { page } }),
        api.get("/admin/dashboard"),
      ]);
      if (id !== requestId.current) return;
      setRows(data.data.items);
      setPages(data.data.pages);
      setStats(dashboard.data);
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e));
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }
  useEffect(() => {
    if (user?.role === "admin") load();
  }, [tab, page, user?.role]);
  async function action(url: string, data?: any, method = "patch") {
    setBusy(true);
    setError("");
    try {
      await api.request({ url, data, method });
      await load();
      showToast("Store updated.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (user?.role !== "admin")
    return <ErrorNotice message="Administrator access required." />;
  const transitions: Record<string, string[]> = {
    placed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  };
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-serif italic">Atelier Board</h1>
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            ["Delivered revenue", formatPrice(stats.revenue)],
            ["Orders", stats.orders],
            ["Customers", stats.users],
            ["Active products", stats.products],
            ["Low stock", stats.lowStock],
          ].map(([label, value]) => (
            <div className="aura-panel" key={label}>
              <p className="text-sm text-neutral-500">{label}</p>
              <p className="text-2xl mt-2">{value}</p>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {["products", "orders", "users"].map((t) => (
          <Button
            key={t}
            variant={tab === t ? "primary" : "secondary"}
            onClick={() => {
              if (t === tab && page === 1) return;
              requestId.current++;
              setRows([]);
              setTab(t);
              setPage(1);
              setEdit(null);
            }}
          >
            {t}
          </Button>
        ))}
        <Button variant="secondary" disabled={busy} onClick={load}>
          Refresh
        </Button>
        {tab === "products" && (
          <Button onClick={() => setEdit({ ...blank })}>Add product</Button>
        )}
      </div>
      <ErrorNotice message={error} />
      {edit && (
        <ProductEditor
          key={edit.id || "new"}
          product={edit}
          onSaved={() => {
            setEdit(null);
            load();
            showToast("Product saved.");
          }}
          onCancel={() => setEdit(null)}
        />
      )}{" "}
      {busy && <p role="status">Loading store records…</p>}
      {!busy && rows.length === 0 && (
        <p className="aura-panel">No {tab} yet.</p>
      )}
      {tab === "products" && (
        <div className="space-y-3">
          {rows.map((p: Product) => (
            <article
              key={p.id}
              className="aura-panel flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <h2 className="font-medium">{p.name}</h2>
                <p className="text-sm text-neutral-500">
                  {p.category} · {formatPrice(p.price)} · Stock {p.stock} ·{" "}
                  {p.active ? "Visible" : "Archived"}
                </p>
              </div>
              <div className="flex gap-3">
                <Button size="sm" onClick={() => setEdit(p)}>
                  Edit
                </Button>
                {p.active && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Archive ${p.name}? Existing orders will be retained.`,
                        )
                      )
                        action("/products/" + p.id, undefined, "delete");
                    }}
                  >
                    Archive
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {tab === "orders" &&
        rows.map((o: Order) => (
          <div key={o.id} className="space-y-3">
            <OrderCard order={o} />
            <div className="flex flex-wrap gap-3">
              {transitions[o.status]?.map((s) => (
                <Button
                  size="sm"
                  key={s}
                  disabled={busy}
                  onClick={() => {
                    if (
                      s !== "cancelled" ||
                      window.confirm("Cancel this order and restore its stock?")
                    )
                      action("/admin/orders/" + o.id, { status: s });
                  }}
                >
                  {s === "cancelled" ? "Cancel order" : "Mark " + s}
                </Button>
              ))}
            </div>
          </div>
        ))}
      {tab === "users" &&
        rows.map((u: User) => (
          <article
            key={u.id}
            className="aura-panel flex flex-wrap gap-4 justify-between"
          >
            <div>
              <h2>{u.name}</h2>
              <p className="text-sm break-all">
                {u.email} · {u.role} · {u.active ? "Active" : "Disabled"}
              </p>
            </div>
            {u.role !== "admin" && (
              <Button
                disabled={busy}
                size="sm"
                variant="secondary"
                onClick={() =>
                  action("/admin/users/" + u.id, { active: !u.active })
                }
              >
                {u.active ? "Disable account" : "Enable account"}
              </Button>
            )}
          </article>
        ))}
      {pages > 1 && (
        <div className="flex gap-4">
          <Button
            disabled={page <= 1 || busy}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span>
            {page} / {pages}
          </span>
          <Button
            disabled={page >= pages || busy}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
export const Admin = () => (
  <div className="max-w-7xl mx-auto px-5 py-12">
    <AccountGate>
      <Board />
    </AccountGate>
  </div>
);
