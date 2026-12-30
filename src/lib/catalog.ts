// SAMPLE DATA. Products, prices, fabric details and print areas are placeholders
// until the printing partner is confirmed. They will move to the database, managed
// from the admin dashboard. Prices and fabric qualities are in price-list.ts.

import { QUALITIES, type MethodId, type Quality } from "./price-list.ts";

export const IS_SAMPLE_CATALOG = true;

export type Side = "front" | "back";
export type GarmentKind = "tee" | "polo" | "hoodie" | "sweatshirt" | "cap" | "tote";
export type Category = "T-shirts and polos" | "Hoodies and sweatshirts" | "Caps" | "Bags";

export type Colour = { id: string; name: string; hex: string };

/** Printable zone. `cx`/`top`/`scale` place it on the 1000-unit garment drawing; `w`/`h` are real millimetres. */
export type PrintArea = { cx: number; top: number; scale: number; w: number; h: number };

export type Product = {
  slug: string;
  name: string;
  kind: GarmentKind;
  category: Category;
  line: string;
  details: { label: string; value: string }[];
  colours: Colour[];
  sizes: string[];
  /** Garment measurements in cm, one row per size. */
  sizeChart?: { columns: string[]; rows: Record<string, number[]> };
  areas: Partial<Record<Side, PrintArea>>;
  qualities: Quality[];
  /** Print methods offered, with the default first. */
  methods: MethodId[];
};

const C = {
  white: { id: "white", name: "White", hex: "#FAFAFA" },
  black: { id: "black", name: "Black", hex: "#1B1B1D" },
  orange: { id: "orange", name: "Orange", hex: "#FF6B35" },
  blue: { id: "blue", name: "Royal blue", hex: "#2457D6" },
  grey: { id: "grey", name: "Grey", hex: "#B9BBC0" },
  forest: { id: "forest", name: "Forest green", hex: "#1F4D3A" },
  maroon: { id: "maroon", name: "Maroon", hex: "#6B1D2E" },
  natural: { id: "natural", name: "Natural", hex: "#E9DFC9" },
} satisfies Record<string, Colour>;

const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const chart = (chest: number, length: number) => ({
  columns: ["Chest", "Length"],
  rows: Object.fromEntries(
    APPAREL_SIZES.map((size, i) => [size, [chest + i * 5, length + i * 2]]),
  ),
});

const ITEMS: Omit<Product, "qualities">[] = [
  {
    slug: "classic-t-shirt",
    name: "Classic T-shirt",
    kind: "tee",
    category: "T-shirts and polos",
    line: "The everyday crew neck, with room for a big print on both sides.",
    details: [
      { label: "Fabric", value: "100% cotton" },
      { label: "Fit", value: "Regular, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.orange, C.white, C.black, C.blue, C.grey, C.forest, C.maroon],
    sizes: APPAREL_SIZES,
    sizeChart: chart(91, 66),
    areas: {
      front: { cx: 500, top: 262, scale: 0.88, w: 300, h: 400 },
      back: { cx: 500, top: 222, scale: 0.88, w: 300, h: 400 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "polo-t-shirt",
    name: "Polo T-shirt",
    kind: "polo",
    category: "T-shirts and polos",
    line: "A collared shirt for staff and events, with a neat chest logo.",
    details: [
      { label: "Fabric", value: "Cotton blend piqué" },
      { label: "Fit", value: "Regular, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.blue, C.white, C.black, C.maroon, C.forest],
    sizes: APPAREL_SIZES,
    sizeChart: chart(94, 67),
    areas: {
      front: { cx: 610, top: 318, scale: 0.88, w: 100, h: 100 },
      back: { cx: 500, top: 250, scale: 0.88, w: 280, h: 360 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "pullover-hoodie",
    name: "Pullover hoodie",
    kind: "hoodie",
    category: "Hoodies and sweatshirts",
    line: "Brushed inside, with a front pocket and a large print area on the back.",
    details: [
      { label: "Fabric", value: "Cotton blend fleece" },
      { label: "Fit", value: "Relaxed, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.black, C.grey, C.maroon, C.forest, C.blue],
    sizes: APPAREL_SIZES,
    sizeChart: chart(102, 66),
    areas: {
      front: { cx: 500, top: 362, scale: 0.8, w: 280, h: 260 },
      back: { cx: 500, top: 400, scale: 0.8, w: 300, h: 380 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "crew-sweatshirt",
    name: "Crew sweatshirt",
    kind: "sweatshirt",
    category: "Hoodies and sweatshirts",
    line: "A clean crew neck for cooler days and long evenings on campus.",
    details: [
      { label: "Fabric", value: "Cotton blend fleece" },
      { label: "Fit", value: "Relaxed, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.forest, C.grey, C.black, C.white, C.maroon],
    sizes: APPAREL_SIZES,
    sizeChart: chart(100, 65),
    areas: {
      front: { cx: 500, top: 300, scale: 0.8, w: 300, h: 360 },
      back: { cx: 500, top: 270, scale: 0.8, w: 300, h: 400 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "baseball-cap",
    name: "Baseball cap",
    kind: "cap",
    category: "Caps",
    line: "Six panels, an adjustable strap and a front that suits short names.",
    details: [
      { label: "Fabric", value: "Cotton twill" },
      { label: "Fit", value: "One size, adjustable strap" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.white, C.black, C.blue, C.maroon, C.natural],
    sizes: ["One size"],
    areas: { front: { cx: 500, top: 372, scale: 2.1, w: 120, h: 60 } },
    methods: ["embroidery", "dtf"],
  },
  {
    slug: "cotton-tote-bag",
    name: "Cotton tote bag",
    kind: "tote",
    category: "Bags",
    line: "A flat canvas bag that works for events, book fairs and welcome kits.",
    details: [
      { label: "Fabric", value: "Cotton canvas" },
      { label: "Size", value: "38 × 42 cm" },
      { label: "Care", value: "Wash cold. Do not iron on the print." },
    ],
    colours: [C.natural, C.black, C.white],
    sizes: ["One size"],
    areas: {
      front: { cx: 500, top: 452, scale: 1.3, w: 280, h: 300 },
      back: { cx: 500, top: 452, scale: 1.3, w: 280, h: 300 },
    },
    methods: ["dtf", "screen"],
  },
];

export const PRODUCTS: Product[] = ITEMS.map((item) => ({ ...item, qualities: QUALITIES[item.slug]! }));

export const CATEGORIES: Category[] = [
  "T-shirts and polos",
  "Hoodies and sweatshirts",
  "Caps",
  "Bags",
];

export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

export const getColour = (product: Product, id: string): Colour =>
  product.colours.find((c) => c.id === id) ?? product.colours[0]!;

export const sidesOf = (product: Product) =>
  (["front", "back"] as const).filter((side) => product.areas[side]);
