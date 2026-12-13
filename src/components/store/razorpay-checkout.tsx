"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  productId: string;
  productTitle: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export function RazorpayCheckout({ productId, productTitle }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function startCheckout() {
    setLoading(true);
    setError("");

    try {
      const orderResponse = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const order = await orderResponse.json();
      if (!orderResponse.ok) {
        throw new Error(order.error ?? "Could not start checkout");
      }

      await new Promise<void>((resolve, reject) => {
        if (window.Razorpay) {
          resolve();
          return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Could not load payment checkout"));
        document.body.appendChild(script);
      });

      if (!window.Razorpay) {
        throw new Error("Payment checkout is unavailable");
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Skillory Space",
        description: productTitle,
        order_id: order.providerOrderId,
        handler: async (payment: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyResponse = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payment),
            });
            const verified = await verifyResponse.json();
            if (!verifyResponse.ok || !verified.verified) {
              setError(verified.error ?? "Payment could not be verified");
              setLoading(false);
              return;
            }
            router.push("/dashboard/library");
          } catch {
            setError("Payment may have completed, but verification could not be reached. Check your order history before trying again.");
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
        theme: { color: "#397BFF" },
      });

      checkout.open();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start checkout");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={startCheckout}
        disabled={loading}
        className="h-12 w-full rounded-xl border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.24)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] disabled:pointer-events-none disabled:opacity-60"
      >
        {loading ? "Opening checkout..." : "Pay securely"}
      </button>
      {error && <p role="alert" className="mt-3 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">{error}</p>}
    </div>
  );
}
