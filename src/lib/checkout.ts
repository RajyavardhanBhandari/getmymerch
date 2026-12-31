import type { CartLine, PieceName } from "./cart.ts";
import type { Design } from "./design.ts";
import { DELIVERY } from "./price-list.ts";
import type { Options, Sizes } from "./pricing.ts";

// What the checkout page and the orders API agree on. No browser or server code here.

export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
] as const;

export type Contact = {
  name: string; phone: string; email: string;
  pin: string; address: string; area: string; city: string; state: string;
};

export const EMPTY_CONTACT: Contact = { name: "", phone: "", email: "", pin: "", address: "", area: "", city: "", state: "" };

/** Ten digits, whether or not the person typed +91, a leading 0, spaces or dashes. */
export function cleanPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2)
    : digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
}

/** Tidies what was typed and says what to fix, field by field. */
export function checkContact(raw: Partial<Record<keyof Contact, unknown>> | null | undefined) {
  const text = (key: keyof Contact) => (typeof raw?.[key] === "string" ? (raw[key] as string) : "").replace(/\s+/g, " ").trim();
  const contact: Contact = {
    name: text("name"), phone: cleanPhone(text("phone")), email: text("email"), pin: text("pin").replace(/\s/g, ""),
    address: text("address"), area: text("area"), city: text("city"), state: text("state"),
  };
  const errors: Partial<Record<keyof Contact, string>> = {};
  const need = (key: keyof Contact, ok: boolean, words: string) => { if (!ok) errors[key] = words; };
  const between = (s: string, min: number, max: number) => s.length >= min && s.length <= max;
  need("name", between(contact.name, 2, 80), "Enter the name for the parcel.");
  need("phone", /^[6-9]\d{9}$/.test(contact.phone), "Enter a 10-digit Indian mobile number.");
  need("email", contact.email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email), "Enter an email address, like name@example.com.");
  need("pin", /^[1-9]\d{5}$/.test(contact.pin), "Enter a 6-digit PIN code.");
  need("address", between(contact.address, 3, 160), "Enter the house or flat number and street.");
  need("area", contact.area.length <= 120, "Keep this under 120 letters.");
  need("city", between(contact.city, 2, 60), "Enter the city or town.");
  need("state", (STATES as readonly string[]).includes(contact.state), "Choose the state.");
  return { contact, errors, ok: !Object.keys(errors).length };
}

/** Delivery charge in paise. */
export const deliveryFor = (subtotal: number) => (subtotal >= DELIVERY.freeFrom * 100 ? 0 : DELIVERY.fee * 100);

export type Discount = { code: string; off: number };
export type DiscountAnswer = Discount | { refused: "unknown" | "ended" | "used_up" | "already_used" | "first_order_only" | "too_small"; minSubtotal?: number };

/** Codes are typed on phones, so case and spaces do not matter. */
export const cleanCode = (raw: string) => raw.replace(/\s/g, "").toUpperCase();

/** Free delivery goes by the price before the discount, so a code never adds a delivery charge. */
export const totalOf = (subtotal: number, off = 0) => subtotal - off + deliveryFor(subtotal);

/** A picture used in the order. `original` is false when only the smaller screen copy is left. */
export type OrderFile = { id: string; name: string; w: number; h: number; original: boolean };

export type OrderLine = Pick<CartLine, "slug" | "colour" | "options" | "design" | "sizes" | "names">;

export type OrderRequest = {
  /** Sending the same request twice never makes two orders. */
  requestId: string;
  contact: Contact;
  lines: OrderLine[];
  files: OrderFile[];
  discountCode?: string;
  /** The total the customer saw, in paise. The API refuses the order if its own total differs. */
  total: number;
};

export type OrderItem = {
  slug: string; product: string; colour: string; colourName: string; options: Options; optionNames: string;
  design: Design; sizes: Sizes; names?: { layerId: string; rows: PieceName[] };
  qty: number; unit: number; total: number;
};

export type OrderStatus = "pending_payment" | "paid";

/** What the customer may see about an order. */
export type OrderView = {
  number: string;
  status: OrderStatus;
  test: boolean;
  createdAt: string;
  paidAt: string | null;
  contact: Contact;
  items: OrderItem[];
  files: (OrderFile & { uploaded: boolean })[];
  subtotal: number;
  discount: number;
  discountCode: string | null;
  delivery: number;
  total: number;
  /** Why the latest attempt did not go through, in the payment company's words. */
  paymentProblem: string | null;
};

/** What the browser needs to open the payment window. */
export type PaymentStart = { provider: "razorpay" | "demo"; key: string; providerOrderId: string; amount: number };

export type Customer = { email: string; /** The address of the latest order. */ contact: Contact | null };

export type SavedDesign = {
  id: string; name: string; slug: string; colour: string; options: Options; design: Design; updatedAt: string;
  files: { id: string; name: string; original: boolean; uploaded: boolean }[];
};

export type CheckoutState = { open: boolean; test: boolean };
