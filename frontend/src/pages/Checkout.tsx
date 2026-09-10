import { ConfettiEffect } from "../components/Common/ConfettiEffect";
import React, { useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../services/api";
import { useStore } from "../hooks/useStore";
import { Address, Order } from "../types";
import { AccountGate } from "./Profile";
import {
  AddressFields,
  emptyAddress,
  ErrorNotice,
  OrderCard,
} from "../components/Common/Commerce";
import { Button } from "../components/Common/Button";
import { formatPrice } from "../utils/format";
function CheckoutForm() {
  const { cart, clearCart, setActivePage } = useStore();
  const [address, setAddress] = useState<Address>({ ...emptyAddress }),
    [saved, setSaved] = useState<Address[]>([]),
    [quote, setQuote] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [order, setOrder] = useState<Order | null>(null);
  const key = useRef(crypto.randomUUID());
  const items = cart.map((i) => ({
    productId: i.product.id,
    quantity: i.quantity,
    size: i.selectedSize || "",
    color: i.selectedColor || "",
  }));
  const signature = JSON.stringify(items);
  const refresh = async () => {
    setQuote(null);
    setError("");
    try {
      setQuote((await api.post("/checkout/quote", { items })).data);
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  useEffect(() => {
    if (cart.length) refresh();
    key.current = crypto.randomUUID();
  }, [signature]);
  useEffect(() => {
    api
      .get("/addresses")
      .then((r) => {
        setSaved(r.data);
        if (r.data[0]) setAddress(r.data[0]);
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || busy) return;
    setBusy(true);
    setError("");
    try {
      const payload = {
        items,
        address,
        expectedTotal: quote.total,
        paymentMethod: "cash_on_delivery",
      };
      const fingerprint = JSON.stringify(payload);
      let pending: { key: string; fingerprint: string } | null = null;
      try {
        pending = JSON.parse(
          sessionStorage.getItem("aurastyle-checkout-request") || "null",
        );
      } catch {}
      if (!pending || pending.fingerprint !== fingerprint) {
        pending = { key: crypto.randomUUID(), fingerprint };
        sessionStorage.setItem(
          "aurastyle-checkout-request",
          JSON.stringify(pending),
        );
      }
      const response = await api.post("/orders", payload, {
        headers: { "Idempotency-Key": pending.key },
      });
      sessionStorage.removeItem("aurastyle-checkout-request");
      setOrder(response.data);
      clearCart();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (order)
    return (
      <div className="space-y-6">
        <ConfettiEffect active />
        <h1 className="text-4xl font-serif italic">
          Thank you. Your order is placed.
        </h1>
        <p>
          Pay {formatPrice(order.total)} on delivery. Track progress from your
          account.
        </p>
        <OrderCard order={order} />
        <Button onClick={() => setActivePage("profile")}>
          View order history
        </Button>
      </div>
    );
  if (!cart.length)
    return (
      <div className="aura-panel space-y-4">
        <h1 className="text-3xl font-serif">Your bag is empty</h1>
        <Button onClick={() => setActivePage("shop")}>
          Browse collections
        </Button>
      </div>
    );
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-serif italic">Checkout</h1>
      <ErrorNotice message={error} />
      <div className="grid lg:grid-cols-2 gap-8">
        <form onSubmit={submit} className="aura-panel space-y-5">
          <h2 className="text-2xl font-serif">Delivery details</h2>
          {saved.length > 0 && (
            <label className="block text-sm">
              Use a saved address
              <select
                className="aura-input mt-2"
                value={address.id || ""}
                onChange={(e) => {
                  setAddress(
                    saved.find((a) => a.id === Number(e.target.value)) || {
                      ...emptyAddress,
                    },
                  );
                  key.current = crypto.randomUUID();
                }}
              >
                <option value="">New address</option>
                {saved.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} — {a.city}, {a.postalCode}
                  </option>
                ))}
              </select>
            </label>
          )}
          <AddressFields
            value={address}
            onChange={(a) => {
              setAddress(a);
              key.current = crypto.randomUUID();
            }}
          />
          <fieldset className="border-t border-neutral-500/20 pt-4">
            <legend className="font-medium">Payment</legend>
            <p className="mt-3 text-sm">
              Cash on delivery. No online payment is collected.
            </p>
          </fieldset>
          <Button type="submit" disabled={busy || !quote} className="w-full">
            {busy
              ? "Placing order…"
              : quote
                ? `Place order · ${formatPrice(quote.total)}`
                : "Waiting for order total"}
          </Button>
        </form>
        <aside className="aura-panel space-y-4 self-start">
          <h2 className="text-2xl font-serif">Order summary</h2>
          {(quote?.items || items).map((item: any, i: number) => (
            <div
              key={i}
              className="flex justify-between gap-3 border-b border-neutral-500/20 pb-3"
            >
              <span>
                {item.name || cart[i]?.product.name} × {item.quantity}
              </span>
              <span>
                {item.subtotal != null ? formatPrice(item.subtotal) : "—"}
              </span>
            </div>
          ))}
          {quote && (
            <>
              <p className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatPrice(quote.subtotal)}</span>
              </p>
              <p className="flex justify-between">
                <span>Shipping</span>
                <span>{formatPrice(quote.shipping)}</span>
              </p>
              <p className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span>{formatPrice(quote.total)}</span>
              </p>
            </>
          )}
          <p className="text-sm text-neutral-500">
            ₹99 shipping. Free for orders of ₹3,000 or more. Stock is confirmed
            when you place the order.
          </p>
          <Button variant="secondary" disabled={busy} onClick={refresh}>
            Refresh total
          </Button>
          <button
            className="block underline text-sm"
            onClick={() => setActivePage("shop")}
          >
            Continue shopping
          </button>
        </aside>
      </div>
    </div>
  );
}
export const Checkout = () => (
  <div className="max-w-6xl mx-auto px-5 py-12">
    <AccountGate verified>
      <CheckoutForm />
    </AccountGate>
  </div>
);
