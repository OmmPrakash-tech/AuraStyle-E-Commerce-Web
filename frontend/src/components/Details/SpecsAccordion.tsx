import React from "react";
export function SpecsAccordion({ details = [] }: { details?: string[] }) {
  return (
    <div className="space-y-3">
      {details.length > 0 && (
        <details className="aura-panel">
          <summary className="cursor-pointer">Product details</summary>
          <ul className="mt-3 list-disc pl-5 space-y-2 text-sm">
            {details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </details>
      )}
      <details className="aura-panel">
        <summary className="cursor-pointer">Delivery & payment</summary>
        <p className="mt-3 text-sm">
          Delivery within India. Shipping is ₹99, or free on orders of ₹3,000
          and above. Payment is collected on delivery. Track fulfillment in your
          account.
        </p>
      </details>
      <details className="aura-panel">
        <summary className="cursor-pointer">Fit & care</summary>
        <p className="mt-3 text-sm">
          Choose from the sizes listed for this product. Follow the care
          instructions supplied with the garment.
        </p>
      </details>
    </div>
  );
}
