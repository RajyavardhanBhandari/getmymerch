// SAMPLE DATA. Products, prices, fabric details and print areas are placeholders
// until the printing partner is confirmed. They will move to the database, managed
// from the admin dashboard. Prices and fabric qualities are in price-list.ts.

import { QUALITIES, type MethodId, type Quality } from "./price-list.ts";

export const IS_SAMPLE_CATALOG = true;

export type Side = "front" | "back";
/** Names of the picture sets in public/products. */
export type GarmentKind =
  | "tee" | "polo" | "hoodie" | "sweat" | "cap" | "tote" | "mug" | "bottle" | "tumbler" | "notebook"
  | "pen" | "coaster" | "deskmat" | "keychain" | "badge" | "button";
export type Category =
  | "T-shirts and polos" | "Hoodies and sweatshirts" | "Caps" | "Bags" | "Drinkware"
  | "Desk and stationery" | "Badges and keychains";

export type Colour = { id: string; name: string; hex: string };

/** Printable zone. `cx`/`top`/`scale` place it on the 1000-unit product picture; `w`/`h` are real millimetres. */
export type PrintArea = { cx: number; top: number; scale: number; w: number; h: number; round?: boolean };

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
  navy: { id: "navy", name: "Navy", hex: "#1B2748" },
  red: { id: "red", name: "Red", hex: "#C8202F" },
  yellow: { id: "yellow", name: "Yellow", hex: "#F6BE1E" },
  sky: { id: "sky", name: "Sky blue", hex: "#A9CBEA" },
  pink: { id: "pink", name: "Pink", hex: "#F3B7C6" },
  lavender: { id: "lavender", name: "Lavender", hex: "#BDB1E0" },
  olive: { id: "olive", name: "Olive", hex: "#5F6440" },
} satisfies Record<string, Colour>;

const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];
const ONE_SIZE = ["One size"];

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
    colours: [C.orange, C.white, C.black, C.navy, C.blue, C.sky, C.grey, C.red, C.maroon, C.forest, C.olive, C.yellow, C.lavender, C.pink],
    sizes: APPAREL_SIZES,
    sizeChart: chart(91, 66),
    areas: {
      front: { cx: 500, top: 292, scale: 1.266, w: 300, h: 400 },
      back: { cx: 500, top: 222, scale: 1.266, w: 300, h: 400 },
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
    colours: [C.navy, C.white, C.black, C.blue, C.sky, C.grey, C.red, C.maroon, C.forest, C.olive, C.yellow, C.orange, C.lavender, C.pink],
    sizes: APPAREL_SIZES,
    sizeChart: chart(94, 67),
    areas: {
      front: { cx: 620, top: 350, scale: 1.266, w: 100, h: 100 },
      back: { cx: 500, top: 270, scale: 1.266, w: 280, h: 360 },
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
    colours: [C.black, C.grey, C.navy, C.maroon, C.forest, C.olive, C.blue, C.red, C.orange, C.lavender, C.white],
    sizes: APPAREL_SIZES,
    sizeChart: chart(102, 66),
    areas: {
      front: { cx: 500, top: 436, scale: 0.877, w: 280, h: 220 },
      back: { cx: 500, top: 420, scale: 0.877, w: 300, h: 380 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "crew-sweatshirt",
    name: "Crew sweatshirt",
    kind: "sweat",
    category: "Hoodies and sweatshirts",
    line: "A clean crew neck for cooler days and long evenings on campus.",
    details: [
      { label: "Fabric", value: "Cotton blend fleece" },
      { label: "Fit", value: "Relaxed, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.forest, C.grey, C.black, C.white, C.navy, C.maroon, C.olive, C.red, C.lavender, C.sky],
    sizes: APPAREL_SIZES,
    sizeChart: chart(100, 65),
    areas: {
      front: { cx: 500, top: 342, scale: 0.877, w: 300, h: 360 },
      back: { cx: 500, top: 290, scale: 0.877, w: 300, h: 400 },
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
    colours: [C.navy, C.white, C.black, C.blue, C.red, C.maroon, C.forest, C.natural],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 300, scale: 4.167, w: 100, h: 55 } },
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
    colours: [C.natural, C.black, C.white, C.navy, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 500, scale: 1.316, w: 280, h: 300 },
    },
    methods: ["dtf", "screen"],
  },
  {
    slug: "ceramic-mug",
    name: "Ceramic mug",
    kind: "mug",
    category: "Drinkware",
    line: "The desk regular, with a print that faces you when you drink right-handed.",
    details: [
      { label: "Material", value: "Glazed ceramic" },
      { label: "Size", value: "9.5 cm tall, 325 ml" },
      { label: "Care", value: "Hand wash to keep the print bright." },
    ],
    colours: [C.white, C.black, C.blue, C.orange, C.forest, C.sky],
    sizes: ONE_SIZE,
    areas: { front: { cx: 410, top: 262, scale: 6.667, w: 58, h: 68 } },
    methods: ["uv"],
  },
  {
    slug: "steel-bottle",
    name: "Steel bottle",
    kind: "bottle",
    category: "Drinkware",
    line: "A powder-coated bottle for desks, gyms and long train rides.",
    details: [
      { label: "Material", value: "Stainless steel, powder coated" },
      { label: "Size", value: "25 cm tall" },
      { label: "Care", value: "Hand wash. Do not put it in a microwave." },
    ],
    colours: [C.black, C.white, C.navy, C.blue, C.orange, C.forest, C.maroon, C.sky],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 400, scale: 3.509, w: 48, h: 120 } },
    methods: ["uv", "engraving"],
  },
  {
    slug: "travel-tumbler",
    name: "Travel tumbler",
    kind: "tumbler",
    category: "Drinkware",
    line: "A lidded tumbler that takes coffee from the kitchen to the commute.",
    details: [
      { label: "Material", value: "Stainless steel, plastic lid" },
      { label: "Size", value: "17 cm tall, 450 ml" },
      { label: "Care", value: "Hand wash. Do not put it in a microwave." },
    ],
    colours: [C.white, C.black, C.navy, C.blue, C.forest, C.maroon, C.orange],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 340, scale: 4.878, w: 50, h: 90 } },
    methods: ["uv", "engraving"],
  },
  {
    slug: "hardcover-notebook",
    name: "Hardcover notebook",
    kind: "notebook",
    category: "Desk and stationery",
    line: "An A5 notebook with an elastic band and a ribbon marker.",
    details: [
      { label: "Cover", value: "Soft-touch hard cover" },
      { label: "Size", value: "A5, 14.8 × 21 cm" },
      { label: "Pages", value: "Ruled" },
    ],
    colours: [C.black, C.navy, C.orange, C.blue, C.maroon, C.forest, C.natural, C.sky],
    sizes: ONE_SIZE,
    areas: { front: { cx: 455, top: 180, scale: 3.731, w: 95, h: 170 } },
    methods: ["uv", "engraving"],
  },
  {
    slug: "metal-pen",
    name: "Metal pen",
    kind: "pen",
    category: "Desk and stationery",
    line: "A weighty pen in a gift box, with your name along the barrel.",
    details: [
      { label: "Material", value: "Lacquered metal" },
      { label: "Size", value: "13.5 cm long" },
      { label: "Refill", value: "Blue ink, replaceable" },
    ],
    colours: [C.black, C.white, C.navy, C.blue, C.maroon, C.forest],
    sizes: ONE_SIZE,
    areas: { front: { cx: 390, top: 481, scale: 5.263, w: 44, h: 7 } },
    methods: ["engraving", "uv"],
  },
  {
    slug: "round-coaster",
    name: "Round coaster",
    kind: "coaster",
    category: "Desk and stationery",
    line: "A small print people see several times a day.",
    details: [
      { label: "Size", value: "9.4 cm across" },
      { label: "Base", value: "Cork, so it does not slip" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.white, C.black, C.blue, C.orange, C.natural, C.forest],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 172, scale: 8.197, w: 80, h: 80, round: true } },
    methods: ["uv"],
  },
  {
    slug: "desk-mat",
    name: "Desk mat",
    kind: "deskmat",
    category: "Desk and stationery",
    line: "Room for a keyboard, a mouse and a design from edge to edge.",
    details: [
      { label: "Top", value: "Smooth woven cloth" },
      { label: "Size", value: "60 × 30 cm" },
      { label: "Base", value: "Non-slip rubber" },
    ],
    colours: [C.black, C.white, C.navy, C.grey, C.blue, C.forest],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 308, scale: 1.449, w: 560, h: 265 } },
    methods: ["dtf"],
  },
  {
    slug: "metal-keychain",
    name: "Metal keychain",
    kind: "keychain",
    category: "Badges and keychains",
    line: "A small metal tag that survives keys, pockets and bags.",
    details: [
      { label: "Material", value: "Metal frame, enamel face" },
      { label: "Size", value: "3.1 × 5 cm" },
      { label: "Care", value: "Wipe clean with a dry cloth." },
    ],
    colours: [C.white, C.black, C.blue, C.orange, C.red, C.forest],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 537, scale: 8.475, w: 22, h: 40 } },
    methods: ["uv", "engraving"],
  },
  {
    slug: "magnetic-name-badge",
    name: "Magnetic name badge",
    kind: "badge",
    category: "Badges and keychains",
    line: "Names your team without a pinhole in the shirt.",
    details: [
      { label: "Face", value: "Clear domed finish" },
      { label: "Size", value: "7.6 × 3 cm" },
      { label: "Fixing", value: "Magnets, no pin" },
    ],
    colours: [C.white, C.black, C.navy, C.blue, C.orange, C.maroon],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 392, scale: 10.204, w: 66, h: 22 } },
    methods: ["uv", "engraving"],
  },
  {
    slug: "button-badge",
    name: "Button badge",
    kind: "button",
    category: "Badges and keychains",
    line: "The small one people collect, for fests, launches and causes.",
    details: [
      { label: "Finish", value: "Glossy cover over the print" },
      { label: "Size", value: "5.8 cm across" },
      { label: "Fixing", value: "Pin or magnet" },
    ],
    colours: [C.white, C.black, C.yellow, C.orange, C.blue, C.pink, C.red],
    sizes: ONE_SIZE,
    areas: { front: { cx: 500, top: 184, scale: 13.158, w: 48, h: 48, round: true } },
    methods: ["uv"],
  },
];

export const PRODUCTS: Product[] = ITEMS.map((item) => ({ ...item, qualities: QUALITIES[item.slug]! }));

export const CATEGORIES: Category[] = [
  "T-shirts and polos",
  "Hoodies and sweatshirts",
  "Caps",
  "Bags",
  "Drinkware",
  "Desk and stationery",
  "Badges and keychains",
];

export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

export const getColour = (product: Product, id: string): Colour =>
  product.colours.find((c) => c.id === id) ?? product.colours[0]!;

export const sidesOf = (product: Product) =>
  (["front", "back"] as const).filter((side) => product.areas[side]);

/** Address of a category on the shop page. */
export const categoryAnchor = (category: string) => category.split(" ")[0]!.toLowerCase();
