import type { Contact, PaymentStart } from "../checkout";
import { OrderError } from "./client";

// Razorpay's own payment window. Card and UPI details are typed there and never reach us.
// https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/

type Answer = { razorpay_payment_id: string; razorpay_signature: string };
type Window_ = { open(): void };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => Window_ } }

let loading: Promise<void> | undefined;
export const loadRazorpay = () =>
  (loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new OrderError("offline", "The payment window could not load. Check your connection and try again."));
    };
    document.head.append(script);
  }));

/** Resolves with the signed answer, or null when the person closes the window. */
export async function payWithRazorpay(start: PaymentStart, order: { number: string; contact: Contact }) {
  await loadRazorpay();
  return new Promise<{ paymentId: string; signature: string } | null>((resolve) => {
    new window.Razorpay!({
      key: start.key, amount: start.amount, currency: "INR", order_id: start.providerOrderId,
      name: "GetMyMerch", description: `Order ${order.number}`,
      prefill: { name: order.contact.name, email: order.contact.email, contact: `+91${order.contact.phone}` },
      theme: { color: "#2563eb" },
      handler: (a: Answer) => resolve({ paymentId: a.razorpay_payment_id, signature: a.razorpay_signature }),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}
