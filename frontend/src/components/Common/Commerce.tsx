import React, { useState } from "react";
import { Address, Order } from "../../types";
import { formatPrice } from "../../utils/format";
import { imageUrl } from "../../services/productService";
import { Button } from "./Button";
export const emptyAddress: Address = {
  name: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  phone: "",
  country: "India",
};
export const ErrorNotice = ({ message }: { message: string }) =>
  message ? (
    <p
      role="alert"
      className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300"
    >
      {message}
    </p>
  ) : null;
export function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block space-y-2 text-sm">
      <span>{label}</span>
      <input {...props} className="aura-input" />
    </label>
  );
}
export function AddressFields({
  value,
  onChange,
}: {
  value: Address;
  onChange: (address: Address) => void;
}) {
  const fields: [keyof Address, string, string?][] = [
    ["name", "Recipient name"],
    ["line1", "Street address"],
    ["line2", "Apartment / landmark (optional)"],
    ["city", "City"],
    ["state", "State"],
    ["postalCode", "PIN code"],
    ["phone", "Mobile number"],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(([key, label]) => (
        <Field
          key={key}
          label={label}
          name={key}
          value={value[key] || ""}
          onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          required={key !== "line2"}
          maxLength={key === "postalCode" ? 6 : 200}
          autoComplete={
            key === "name"
              ? "name"
              : key === "line1"
                ? "address-line1"
                : key === "postalCode"
                  ? "postal-code"
                  : key === "phone"
                    ? "tel"
                    : undefined
          }
          pattern={
            key === "postalCode"
              ? "[1-9][0-9]{5}"
              : key === "phone"
                ? "(\\+91[ -]?)?[6-9][0-9]{9}"
                : undefined
          }
          inputMode={
            key === "postalCode"
              ? "numeric"
              : key === "phone"
                ? "tel"
                : undefined
          }
        />
      ))}
      <p className="text-sm text-neutral-500">
        Delivery within India. Pay cash on delivery.
      </p>
    </div>
  );
}
export function OrderCard({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const stages = ["placed", "processing", "shipped", "delivered"];
  return (
    <article className="aura-panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-medium break-all">
            Order {order.id.slice(0, 8).toUpperCase()}
          </h3>
          <p className="text-sm text-neutral-500">
            {new Date(order.createdAt).toLocaleDateString("en-IN")} ·{" "}
            {formatPrice(order.total)}
          </p>
        </div>
        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-sm capitalize">
          {order.status}
        </span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          {open ? "Hide details" : "View order"}
        </Button>
      </div>
      {open && (
        <>
          <ol
            className="flex flex-wrap gap-3 text-sm"
            aria-label="Order progress"
          >
            {stages.map((s, i) => (
              <li
                key={s}
                className={
                  order.status !== "cancelled" &&
                  i <= stages.indexOf(order.status)
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-neutral-500"
                }
              >
                {i + 1}. {s}
              </li>
            ))}
          </ol>
          <div className="divide-y divide-neutral-500/20">
            {order.items.map((item, i) => (
              <div key={i} className="flex gap-4 py-3">
                <img
                  src={imageUrl(item.image)}
                  alt={item.name}
                  className="w-16 h-20 object-cover rounded"
                />
                <div className="min-w-0">
                  <p>{item.name}</p>
                  <p className="text-sm text-neutral-500">
                    Qty {item.quantity} {item.size && ` · Size ${item.size}`}{" "}
                    {item.color && ` · Color ${item.color}`}
                  </p>
                  <p>{formatPrice(item.subtotal)}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm">
            Subtotal {formatPrice(order.subtotal)} · Shipping{" "}
            {formatPrice(order.shipping)} · Total {formatPrice(order.total)}
          </p>
          <p className="text-sm">Cash on delivery · {order.paymentStatus}</p>
          <address className="text-sm not-italic">
            {order.address.name}
            <br />
            {order.address.line1}, {order.address.line2}
            <br />
            {order.address.city}, {order.address.state}{" "}
            {order.address.postalCode}
            <br />
            {order.address.phone}
          </address>
        </>
      )}
    </article>
  );
}
