// SAMPLE DATA. Products, prices, fabric details and print areas are placeholders
// until the printing partner is confirmed. They will move to the database, managed
// from the admin dashboard. Prices and fabric qualities are in price-list.ts.

import { withSurfaces } from "./surfaces.ts";
import { QUALITIES, type MethodId, type Quality } from "./price-list.ts";

export const IS_SAMPLE_CATALOG = true;

export type Side = "front" | "back";
/** Names of the picture sets in public/products. */
export type GarmentKind =
  | "tee" | "polo" | "hoodie" | "sweat" | "cap" | "tote" | "mug" | "bottle" | "tumbler" | "notebook"
  | "pen" | "coaster" | "deskmat" | "keychain" | "badge" | "button"
  | "oversized" | "longsleeve" | "kids" | "ziphoodie" | "bucket" | "beanie" | "apron" | "backpack" | "drawstring"
  | "sleeve" | "pouch" | "enamel" | "sipper" | "flask" | "spiral" | "penstand" | "deskcal" | "infinity"
  | "mousepad" | "idcard" | "magnet" | "opener" | "luggagetag" | "patch" | "sticker" | "powerbank" | "usb"
  | "charger" | "phonestand" | "kit" | "cushion" | "frame" | "poster" | "clock" | "umbrella" | "trophy";
export type Category =
  | "T-shirts and polos" | "Hoodies and sweatshirts" | "Caps and aprons" | "Bags" | "Drinkware"
  | "Desk and stationery" | "Badges and keychains" | "Tech" | "Home and gifts";

export type Colour = { id: string; name: string; hex: string };

export type Rect = { x: number; y: number; w: number; h: number };
/** A part of the surface that gets in the way. A `seam` can be printed on, but not across its edge. */
export type PrintZone = Rect & { name: string; seam?: boolean };
/**
 * The usual place for a print. `cx`/`top`/`scale` place it on the 1000-unit product picture; `w`/`h` are
 * real millimetres. `full` is everything that can be printed, and `zones` what is in the way, both in
 * millimetres from the top left of the usual place. They come from surfaces.ts.
 */
export type PrintArea = { cx: number; top: number; scale: number; w: number; h: number; round?: boolean; garment?: boolean; full?: Rect; zones?: PrintZone[] };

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
      front: { cx: 500, top: 235, scale: 1.266, w: 300, h: 400 },
      back: { cx: 500, top: 195, scale: 1.266, w: 300, h: 400 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "oversized-t-shirt",
    name: "Oversized T-shirt",
    kind: "oversized",
    category: "T-shirts and polos",
    line: "Dropped shoulders and a boxy cut, made for prints that fill the back.",
    details: [
      { label: "Fabric", value: "100% cotton" },
      { label: "Fit", value: "Oversized, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.lavender, C.white, C.black, C.olive, C.maroon, C.navy, C.grey, C.natural, C.pink],
    sizes: APPAREL_SIZES,
    sizeChart: chart(106, 70),
    areas: {
      front: { cx: 500, top: 272, scale: 1.111, w: 320, h: 420 },
      back: { cx: 500, top: 222, scale: 1.111, w: 320, h: 430 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "long-sleeve-t-shirt",
    name: "Long-sleeve T-shirt",
    kind: "longsleeve",
    category: "T-shirts and polos",
    line: "A classic tee for cooler mornings, with snug ribbed cuffs.",
    details: [
      { label: "Fabric", value: "100% cotton" },
      { label: "Fit", value: "Regular, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.navy, C.white, C.black, C.grey, C.maroon, C.forest, C.red, C.yellow],
    sizes: APPAREL_SIZES,
    sizeChart: chart(92, 68),
    areas: {
      front: { cx: 500, top: 316, scale: 0.877, w: 300, h: 400 },
      back: { cx: 500, top: 281, scale: 0.877, w: 300, h: 400 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "kids-t-shirt",
    name: "Kids T-shirt",
    kind: "kids",
    category: "T-shirts and polos",
    line: "For school teams, birthdays and small people with big opinions.",
    details: [
      { label: "Fabric", value: "100% cotton" },
      { label: "Fit", value: "Regular, ages 2 to 12" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.yellow, C.white, C.sky, C.pink, C.red, C.blue, C.orange, C.lavender, C.forest, C.navy],
    sizes: ["2–4 yrs", "5–6 yrs", "7–8 yrs", "9–10 yrs", "11–12 yrs"],
    sizeChart: { columns: ["Chest", "Length"], rows: { "2–4 yrs": [61, 41], "5–6 yrs": [68, 46], "7–8 yrs": [74, 50], "9–10 yrs": [80, 55], "11–12 yrs": [86, 60] } },
    areas: {
      front: { cx: 500, top: 293, scale: 1.786, w: 220, h: 280 },
      back: { cx: 500, top: 229, scale: 1.786, w: 220, h: 280 },
    },
    methods: ["dtf", "screen"],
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
      front: { cx: 620, top: 325, scale: 1.266, w: 100, h: 100 },
      back: { cx: 500, top: 270, scale: 1.266, w: 280, h: 360 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "pullover-hoodie",
    name: "Pullover hoodie",
    kind: "hoodie",
    category: "Hoodies and sweatshirts",
    line: "Brushed inside, with a front pocket and room for a big print on the back.",
    details: [
      { label: "Fabric", value: "Cotton blend fleece" },
      { label: "Fit", value: "Relaxed, unisex" },
      { label: "Care", value: "Wash cold, inside out. Do not iron on the print." },
    ],
    colours: [C.black, C.grey, C.navy, C.maroon, C.forest, C.olive, C.blue, C.red, C.orange, C.lavender, C.white],
    sizes: APPAREL_SIZES,
    sizeChart: chart(102, 66),
    areas: {
      front: { cx: 500, top: 388, scale: 0.877, w: 280, h: 220 },
      back: { cx: 500, top: 420, scale: 0.877, w: 300, h: 380 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "zip-hoodie",
    name: "Zip hoodie",
    kind: "ziphoodie",
    category: "Hoodies and sweatshirts",
    line: "A full metal zip, a small logo on the chest and the big print on the back.",
    details: [
      { label: "Fabric", value: "Cotton blend fleece" },
      { label: "Fit", value: "Relaxed, unisex" },
      { label: "Care", value: "Wash cold, zipped up and inside out. Do not iron on the print." },
    ],
    colours: [C.navy, C.black, C.grey, C.maroon, C.forest, C.olive, C.blue, C.white],
    sizes: APPAREL_SIZES,
    sizeChart: chart(102, 66),
    areas: {
      front: { cx: 586, top: 456, scale: 0.877, w: 90, h: 90 },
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
      front: { cx: 500, top: 305, scale: 0.877, w: 300, h: 360 },
      back: { cx: 500, top: 290, scale: 0.877, w: 300, h: 400 },
    },
    methods: ["dtf", "embroidery", "screen"],
  },
  {
    slug: "baseball-cap",
    name: "Baseball cap",
    kind: "cap",
    category: "Caps and aprons",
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
    slug: "bucket-hat",
    name: "Bucket hat",
    kind: "bucket",
    category: "Caps and aprons",
    line: "A soft brim all the way round, for festivals, beaches and lazy Sundays.",
    details: [
      { label: "Fabric", value: "Cotton twill" },
      { label: "Fit", value: "One size, 58 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.olive, C.white, C.black, C.navy, C.natural, C.pink, C.sky],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 369, scale: 3.030, w: 90, h: 42 },
    },
    methods: ["embroidery", "dtf"],
  },
  {
    slug: "knitted-beanie",
    name: "Knitted beanie",
    kind: "beanie",
    category: "Caps and aprons",
    line: "A warm ribbed knit with a deep fold that holds a stitched logo.",
    details: [
      { label: "Fabric", value: "Soft acrylic knit" },
      { label: "Fit", value: "One size, stretches" },
      { label: "Care", value: "Hand wash, dry flat." },
    ],
    colours: [C.orange, C.black, C.grey, C.navy, C.maroon, C.forest, C.yellow, C.natural],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 485, top: 680, scale: 3.817, w: 80, h: 44 },
    },
    methods: ["embroidery"],
  },
  {
    slug: "work-apron",
    name: "Work apron",
    kind: "apron",
    category: "Caps and aprons",
    line: "For cafés, kitchens and stalls, with a front pocket and long ties.",
    details: [
      { label: "Fabric", value: "Cotton twill" },
      { label: "Size", value: "66 × 81 cm" },
      { label: "Care", value: "Wash cold. Do not iron on the print." },
    ],
    colours: [C.black, C.natural, C.navy, C.forest, C.maroon, C.white, C.orange],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 255, scale: 0.943, w: 200, h: 200 },
    },
    methods: ["dtf", "embroidery", "screen"],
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
    slug: "backpack",
    name: "Everyday backpack",
    kind: "backpack",
    category: "Bags",
    line: "Fits a laptop, a lunch box and a logo people read on the train.",
    details: [
      { label: "Fabric", value: "Water-resistant polyester" },
      { label: "Size", value: "30 × 43 × 12 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.black, C.navy, C.grey, C.maroon, C.forest, C.blue, C.olive],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 269, scale: 1.852, w: 150, h: 105 },
    },
    methods: ["embroidery", "dtf"],
  },
  {
    slug: "drawstring-bag",
    name: "Drawstring bag",
    kind: "drawstring",
    category: "Bags",
    line: "A light sack for sports days, giveaways and gym shoes.",
    details: [
      { label: "Fabric", value: "Woven polyester" },
      { label: "Size", value: "34 × 42 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.blue, C.black, C.white, C.red, C.navy, C.yellow, C.orange, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 347, scale: 1.923, w: 250, h: 250 },
    },
    methods: ["dtf", "screen"],
  },
  {
    slug: "laptop-sleeve",
    name: "Laptop sleeve",
    kind: "sleeve",
    category: "Bags",
    line: "Padded on both sides, with a full-width zip.",
    details: [
      { label: "Fabric", value: "Neoprene" },
      { label: "Size", value: "36 × 26 cm, for 14 inch laptops" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.grey, C.black, C.navy, C.maroon, C.forest, C.natural, C.lavender],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 311, scale: 2.381, w: 290, h: 180 },
    },
    methods: ["dtf"],
  },
  {
    slug: "canvas-pouch",
    name: "Canvas pouch",
    kind: "pouch",
    category: "Bags",
    line: "Holds pens, chargers or make-up, and makes a kind small gift.",
    details: [
      { label: "Fabric", value: "Cotton canvas, metal zip" },
      { label: "Size", value: "23 × 15.5 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.natural, C.black, C.navy, C.olive, C.orange, C.pink, C.white],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 385, scale: 3.704, w: 180, h: 90 },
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
    areas: { front: { cx: 402, top: 275, scale: 6.667, w: 48, h: 64 } },
    methods: ["uv"],
  },
  {
    slug: "enamel-mug",
    name: "Enamel camp mug",
    kind: "enamel",
    category: "Drinkware",
    line: "Light, tough and happy outdoors, with a dark steel rim.",
    details: [
      { label: "Material", value: "Enamel on steel" },
      { label: "Size", value: "8.2 cm tall, 350 ml" },
      { label: "Care", value: "Hand wash. Do not put it in a microwave." },
    ],
    colours: [C.white, C.blue, C.black, C.forest, C.maroon, C.yellow],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 403, top: 375, scale: 6.667, w: 50, h: 50 },
    },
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
    slug: "sports-sipper",
    name: "Sports sipper",
    kind: "sipper",
    category: "Drinkware",
    line: "A squeezy bottle with a push-pull cap for grounds and gyms.",
    details: [
      { label: "Material", value: "BPA-free plastic" },
      { label: "Size", value: "21 cm tall, 650 ml" },
      { label: "Care", value: "Hand wash with warm water." },
    ],
    colours: [C.sky, C.white, C.black, C.red, C.orange, C.yellow, C.blue],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 576, scale: 4.000, w: 46, h: 78 },
    },
    methods: ["uv", "screen"],
  },
  {
    slug: "vacuum-flask",
    name: "Vacuum flask",
    kind: "flask",
    category: "Drinkware",
    line: "The lid is the cup. Steel at both ends, colour in between.",
    details: [
      { label: "Material", value: "Stainless steel, powder coated" },
      { label: "Size", value: "24 cm tall, 500 ml" },
      { label: "Care", value: "Hand wash. Do not put it in a microwave." },
    ],
    colours: [C.maroon, C.white, C.black, C.navy, C.forest, C.blue],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 368, scale: 3.636, w: 44, h: 120 },
    },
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
    slug: "spiral-notebook",
    name: "Spiral notebook",
    kind: "spiral",
    category: "Desk and stationery",
    line: "Lies flat on the desk and takes a cover printed edge to edge.",
    details: [
      { label: "Cover", value: "Thick card" },
      { label: "Size", value: "A5, 14.8 × 21 cm" },
      { label: "Pages", value: "Ruled" },
    ],
    colours: [C.yellow, C.white, C.black, C.blue, C.orange, C.pink, C.sky, C.natural],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 538, top: 138, scale: 3.817, w: 120, h: 190 },
    },
    methods: ["uv"],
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
    slug: "pen-stand",
    name: "Pen stand",
    kind: "penstand",
    category: "Desk and stationery",
    line: "A steel cup with a wooden foot for pens and whatever else collects there.",
    details: [
      { label: "Material", value: "Powder-coated steel, wooden base" },
      { label: "Size", value: "8.2 × 10.2 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.forest, C.white, C.black, C.navy, C.orange, C.blue],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 508, scale: 4.651, w: 50, h: 68 },
    },
    methods: ["uv", "engraving"],
  },
  {
    slug: "desk-calendar",
    name: "Desk calendar",
    kind: "deskcal",
    category: "Desk and stationery",
    line: "Your artwork beside every month, for a year of quiet reminders.",
    details: [
      { label: "Paper", value: "Thick matt pages on a card stand" },
      { label: "Size", value: "21 × 15 cm" },
      { label: "Pages", value: "13, one per month and a cover" },
    ],
    colours: [C.white, C.natural, C.sky],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 316, top: 338, scale: 4.000, w: 88, h: 100 },
    },
    methods: ["uv"],
  },
  {
    slug: "infinity-calendar",
    name: "Infinity calendar",
    kind: "infinity",
    category: "Desk and stationery",
    line: "Turn the blocks each morning. It never runs out of years.",
    details: [
      { label: "Material", value: "Painted wood" },
      { label: "Size", value: "15 × 12 × 6 cm" },
      { label: "Care", value: "Wipe clean with a dry cloth." },
    ],
    colours: [C.white, C.black, C.forest, C.blue, C.maroon, C.natural],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 707, scale: 5.263, w: 130, h: 20 },
    },
    methods: ["uv", "engraving"],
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
    slug: "mouse-pad",
    name: "Mouse pad",
    kind: "mousepad",
    category: "Desk and stationery",
    line: "The smallest billboard on a desk, printed right to the edges.",
    details: [
      { label: "Top", value: "Smooth woven cloth" },
      { label: "Size", value: "23 × 19 cm" },
      { label: "Base", value: "Non-slip rubber" },
    ],
    colours: [C.black, C.white, C.navy, C.grey, C.blue, C.orange],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 178, scale: 3.676, w: 215, h: 175 },
    },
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
  {
    slug: "id-card-holder",
    name: "ID card and lanyard",
    kind: "idcard",
    category: "Badges and keychains",
    line: "A rigid holder, a metal clip and a printed card for staff or events.",
    details: [
      { label: "Card", value: "PVC, 5.4 × 8.6 cm" },
      { label: "Holder", value: "Black rigid plastic" },
      { label: "Lanyard", value: "Plain black, 1.5 cm wide" },
    ],
    colours: [C.white, C.blue, C.orange, C.black, C.yellow, C.sky],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 396, scale: 6.329, w: 54, h: 82 },
    },
    methods: ["uv"],
  },
  {
    slug: "fridge-magnet",
    name: "Fridge magnet",
    kind: "magnet",
    category: "Badges and keychains",
    line: "A glossy little print that stays in the kitchen for years.",
    details: [
      { label: "Finish", value: "Glossy face over a magnet sheet" },
      { label: "Size", value: "8.5 × 6 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.white, C.yellow, C.blue, C.orange, C.pink, C.black],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 260, scale: 8.929, w: 79, h: 54 },
    },
    methods: ["uv"],
  },
  {
    slug: "bottle-opener",
    name: "Bottle opener",
    kind: "opener",
    category: "Badges and keychains",
    line: "Flat steel that slips into a pocket, with room for a logo.",
    details: [
      { label: "Material", value: "Stainless steel, coloured face" },
      { label: "Size", value: "4.2 × 8.8 cm" },
      { label: "Care", value: "Wipe clean with a dry cloth." },
    ],
    colours: [C.red, C.white, C.black, C.navy, C.forest, C.blue],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 469, scale: 8.929, w: 31, h: 40 },
    },
    methods: ["uv", "engraving"],
  },
  {
    slug: "luggage-tag",
    name: "Luggage tag",
    kind: "luggagetag",
    category: "Badges and keychains",
    line: "Makes your bag the easy one to spot on the belt.",
    details: [
      { label: "Material", value: "Faux leather, stitched" },
      { label: "Size", value: "6.6 × 10.8 cm" },
      { label: "Care", value: "Wipe clean with a damp cloth." },
    ],
    colours: [C.orange, C.black, C.navy, C.maroon, C.forest, C.natural],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 526, scale: 5.128, w: 48, h: 70 },
    },
    methods: ["uv", "engraving"],
  },
  {
    slug: "embroidered-patch",
    name: "Embroidered patch",
    kind: "patch",
    category: "Badges and keychains",
    line: "Iron it or sew it on. The stitched edge keeps it from fraying.",
    details: [
      { label: "Fabric", value: "Cotton twill with a stitched edge" },
      { label: "Size", value: "8.4 cm across" },
      { label: "Fixing", value: "Iron on or sew on" },
    ],
    colours: [C.navy, C.white, C.black, C.red, C.forest, C.yellow, C.natural],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 170, scale: 9.434, w: 70, h: 70, round: true },
    },
    methods: ["embroidery"],
  },
  {
    slug: "sticker-pack",
    name: "Sticker pack",
    kind: "sticker",
    category: "Badges and keychains",
    line: "Vinyl stickers with rounded corners, ready to peel.",
    details: [
      { label: "Material", value: "Glossy vinyl, waterproof" },
      { label: "Size", value: "8 × 8 cm each" },
      { label: "Pack", value: "10 stickers of one design" },
    ],
    colours: [C.white, C.black, C.yellow, C.orange, C.blue, C.pink],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 190, scale: 8.621, w: 62, h: 60 },
    },
    methods: ["uv"],
  },
  {
    slug: "power-bank",
    name: "Power bank",
    kind: "powerbank",
    category: "Tech",
    line: "A soft-touch battery that carries your logo to every meeting.",
    details: [
      { label: "Finish", value: "Soft-touch shell" },
      { label: "Size", value: "6.9 × 14.4 cm" },
      { label: "Ports", value: "USB-A and USB-C" },
    ],
    colours: [C.white, C.black, C.navy, C.blue, C.maroon, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 184, scale: 5.263, w: 54, h: 105 },
    },
    methods: ["uv", "engraving"],
  },
  {
    slug: "usb-drive",
    name: "USB drive",
    kind: "usb",
    category: "Tech",
    line: "Hand over the files and the brand in one go.",
    details: [
      { label: "Material", value: "Lacquered body, metal connector" },
      { label: "Size", value: "6 × 2 cm" },
      { label: "Fixing", value: "Key ring" },
    ],
    colours: [C.blue, C.white, C.black, C.red, C.orange, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 522, top: 433, scale: 10.870, w: 34, h: 13 },
    },
    methods: ["uv", "engraving"],
  },
  {
    slug: "wireless-charger",
    name: "Wireless charger",
    kind: "charger",
    category: "Tech",
    line: "A slim pad with a metal ring and a print in the middle.",
    details: [
      { label: "Material", value: "Soft-touch top, metal ring" },
      { label: "Size", value: "10 cm across" },
      { label: "Cable", value: "USB-C, attached" },
    ],
    colours: [C.black, C.white, C.navy, C.sky, C.orange, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 174, scale: 7.042, w: 78, h: 78, round: true },
    },
    methods: ["uv"],
  },
  {
    slug: "phone-stand",
    name: "Phone stand",
    kind: "phonestand",
    category: "Tech",
    line: "Holds a phone upright for calls, recipes and second screens.",
    details: [
      { label: "Material", value: "Coated aluminium" },
      { label: "Size", value: "8.4 × 9.2 × 13 cm" },
      { label: "Fits", value: "Phones up to 9 cm wide" },
    ],
    colours: [C.sky, C.white, C.black, C.navy, C.orange, C.maroon],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 176, scale: 5.814, w: 58, h: 58 },
    },
    methods: ["uv", "engraving"],
  },
  {
    slug: "joining-kit",
    name: "Joining kit",
    kind: "kit",
    category: "Home and gifts",
    line: "A printed box with a bottle, mug, notebook and pen for someone’s first day.",
    details: [
      { label: "Box", value: "Rigid card with a lid" },
      { label: "Inside", value: "Bottle, mug, notebook and pen" },
      { label: "Print", value: "On the lid. Ask us to brand the items inside too." },
    ],
    colours: [C.orange, C.white, C.black, C.navy, C.blue, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 149, scale: 2.326, w: 280, h: 92 },
    },
    methods: ["uv"],
  },
  {
    slug: "cushion",
    name: "Cushion",
    kind: "cushion",
    category: "Home and gifts",
    line: "A soft place for a photo, a pet or a private joke.",
    details: [
      { label: "Cover", value: "Linen-look cotton blend, with a zip" },
      { label: "Size", value: "40 × 40 cm, filler included" },
      { label: "Care", value: "Wash the cover cold, inside out." },
    ],
    colours: [C.natural, C.white, C.yellow, C.navy, C.lavender, C.forest, C.pink],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 196, scale: 2.128, w: 290, h: 290 },
    },
    methods: ["dtf"],
  },
  {
    slug: "framed-print",
    name: "Framed print",
    kind: "frame",
    category: "Home and gifts",
    line: "Your picture on heavy paper, behind a slim black frame.",
    details: [
      { label: "Frame", value: "Black wood, ready to hang" },
      { label: "Size", value: "23 × 29 cm" },
      { label: "Paper", value: "Matt, 200 gsm" },
    ],
    colours: [C.white, C.natural, C.sky, C.black],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 141, scale: 2.899, w: 188, h: 248 },
    },
    methods: ["uv"],
  },
  {
    slug: "hanging-poster",
    name: "Hanging poster",
    kind: "poster",
    category: "Home and gifts",
    line: "A matt print between two wooden bars, with a cord to hang it.",
    details: [
      { label: "Paper", value: "Matt poster paper" },
      { label: "Size", value: "A3, 30 × 42 cm" },
      { label: "Bars", value: "Magnetic wood, reusable" },
    ],
    colours: [C.white, C.natural, C.yellow, C.black, C.navy],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 204, scale: 1.786, w: 275, h: 375 },
    },
    methods: ["uv"],
  },
  {
    slug: "wall-clock",
    name: "Wall clock",
    kind: "clock",
    category: "Home and gifts",
    line: "A printed dial under steady black hands.",
    details: [
      { label: "Case", value: "Black rim, printed dial" },
      { label: "Size", value: "28 cm across" },
      { label: "Power", value: "One AA battery, not included" },
    ],
    colours: [C.white, C.yellow, C.sky, C.navy, C.black],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 174, scale: 3.030, w: 215, h: 215, round: true },
    },
    methods: ["uv"],
  },
  {
    slug: "umbrella",
    name: "Umbrella",
    kind: "umbrella",
    category: "Home and gifts",
    line: "Eight panels and a hooked handle, printed on the panel people see.",
    details: [
      { label: "Canopy", value: "Water-resistant polyester" },
      { label: "Size", value: "1 m across, open" },
      { label: "Frame", value: "Steel, with a hooked handle" },
    ],
    colours: [C.navy, C.black, C.blue, C.red, C.yellow, C.forest, C.orange],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 296, scale: 0.893, w: 190, h: 130 },
    },
    methods: ["dtf", "screen"],
  },
  {
    slug: "award-disc",
    name: "Award disc",
    kind: "trophy",
    category: "Home and gifts",
    line: "A gold-rimmed disc on a black base for people who earned it.",
    details: [
      { label: "Material", value: "Glossy face, metal ring, black base" },
      { label: "Size", value: "14 × 16 cm" },
      { label: "Packing", value: "In a gift box" },
    ],
    colours: [C.white, C.black, C.navy, C.blue, C.maroon, C.forest],
    sizes: ONE_SIZE,
    areas: {
      front: { cx: 500, top: 175, scale: 4.878, w: 82, h: 82, round: true },
    },
    methods: ["uv", "engraving"],
  },
];

export const PRODUCTS: Product[] = ITEMS.map((item) => ({ ...item, areas: withSurfaces(item.kind, item.areas), qualities: QUALITIES[item.slug]! }));

export const CATEGORIES: Category[] = [
  "T-shirts and polos",
  "Hoodies and sweatshirts",
  "Caps and aprons",
  "Bags",
  "Drinkware",
  "Desk and stationery",
  "Badges and keychains",
  "Tech",
  "Home and gifts",
];

export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

export const getColour = (product: Product, id: string): Colour =>
  product.colours.find((c) => c.id === id) ?? product.colours[0]!;

export const sidesOf = (product: Product) =>
  (["front", "back"] as const).filter((side) => product.areas[side]);

/** Short name of a category in addresses, such as "drinkware". */
export const categoryAnchor = (category: string) => category.split(" ")[0]!.toLowerCase();
export const categoryPath = (category: Category) => `/shop/${categoryAnchor(category)}/`;

/** A product name inside a sentence: "classic T-shirt", but still "USB drive". */
export const inSentence = (name: string) => (/^[A-Z][a-z]/.test(name) ? name[0]!.toLowerCase() + name.slice(1) : name);
