import type { Contact, DiscountAnswer, OrderFile, OrderItem, OrderStatus, OrderView } from "../src/lib/checkout.ts";
import type { FileType } from "../src/lib/file-type.ts";
import type { CheckedOrder } from "./check-order.ts";

// What the API needs from the outside. Production uses Supabase and Razorpay; the preview
// and the tests plug in their own versions, so all of them run the same api.ts.

export type Order = Omit<OrderView, "files"> & {
  providerOrderId: string | null;
  items: OrderItem[];
  files: (OrderFile & { uploaded: boolean; type: FileType | null })[];
  status: OrderStatus;
};

export type NewOrder = Omit<CheckedOrder, "code" | "shownTotal"> & { discount: number; discountCode: string | null; total: number; number: string; requestHash: string; test: boolean };

export type Payment = {
  id: string; providerOrderId: string; amount: number; currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string | null; problem: string | null;
};

export interface Database {
  /** Returns the earlier order when the same request arrives again, and "reused" when its contents differ. */
  createOrder(order: NewOrder): Promise<Order | "reused" | "number_taken">;
  getOrder(number: string): Promise<Order | null>;
  findByProviderOrder(providerOrderId: string): Promise<Order | null>;
  /** Keeps the first payment order if two are set at once, and returns the order with the one that was kept. */
  setProviderOrder(number: string, providerOrderId: string): Promise<Order>;
  fileUploaded(number: string, fileId: string, type: FileType, bytes: number): Promise<Order>;
  /** Saves an attempt. A captured payment of the full amount marks the order as paid, once. */
  recordPayment(number: string, payment: Payment): Promise<Order>;
  /** `order` is the number or request id of the order being made or paid, which never counts against itself. */
  quoteDiscount(code: string, subtotal: number, who?: Pick<Contact, "phone" | "email">, order?: string): Promise<DiscountAnswer>;
}

export interface Files {
  put(path: string, bytes: Uint8Array<ArrayBuffer>, type: FileType): Promise<void>;
  get(path: string): Promise<ReadableStream | Blob | null>;
}

export interface Payments {
  provider: "razorpay" | "demo";
  /** The public key id for the payment window. */
  key: string;
  test: boolean;
  createOrder(amount: number, orderNumber: string): Promise<string>;
  payment(id: string): Promise<Payment>;
  paymentsFor(providerOrderId: string): Promise<Payment[]>;
  capture(payment: Payment): Promise<Payment>;
  /** True when the payment window's answer was really signed by the payment company. */
  signedByProvider(providerOrderId: string, paymentId: string, signature: string): Promise<boolean>;
  webhookIsGenuine(body: string, signature: string): Promise<boolean>;
}

export type Deps = { db: Database; files: Files; payments: Payments; /** Signs the private link to an order. */ linkSecret: string };
