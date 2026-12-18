"use client";

// Free-shipping progress meter for a cart under the $50 free-shipping
// threshold. The whole meter (track + label) is a button: tapping runs the
// nudge's unlock (switch the Single to the 2-Pack, lib/cart/useCartShipping.ts).
// Once the cart reaches $50 the hook returns no nudge and this renders nothing.

import type { ShippingNudge } from "@/lib/cart/useCartShipping";

interface ShippingUnlockMeterProps {
  nudge: ShippingNudge | null;
  className?: string;
}

export default function ShippingUnlockMeter({ nudge, className }: ShippingUnlockMeterProps) {
  if (!nudge) return null;

  return (
    <button
      type="button"
      onClick={nudge.unlock}
      aria-label={nudge.ariaLabel}
      className={`group block w-full text-left cursor-pointer ${className ?? ""}`}
      style={{ borderTop: "1px solid #1a1a30", paddingTop: "12px", paddingBottom: "2px" }}
    >
      <div
        className="rounded transition-shadow group-hover:shadow-[0_0_0_1px_rgba(0,229,255,0.5)]"
        style={{ height: "6px", borderRadius: "4px", background: "#14142c", overflow: "hidden" }}
      >
        <div
          className="transition-[filter] group-hover:brightness-125"
          style={{ height: "100%", width: `${nudge.progress}%`, background: "#00E5FF", borderRadius: "4px" }}
        />
      </div>
      <p
        className="font-label uppercase"
        style={{ marginTop: "8px", fontSize: "11px", letterSpacing: "1px", color: "#9a9ab5" }}
      >
        {nudge.label}
      </p>
    </button>
  );
}
