// PLACEHOLDER PRICES chosen by us, in rupees including GST. Replace before taking orders. This file is the whole price list and holds
// data only, so the admin panel can later edit the same rows in the database.
//
// Price of one piece = garment (by quality) + print (by method and print size, for each
// printed side). There is no separate setup charge. Both parts get cheaper as the quantity of one design goes up.

/** Quantity at which each price column starts. Every price row below has one figure per column. */
export const QTY_BREAKS = [1, 5, 10, 25, 50] as const;

export type PriceRow = readonly [number, number, number, number, number];

/** A print is small up to this area in square centimetres, about 10 × 10 cm. */
export const SMALL_PRINT_CM2 = 100;

export type PrintSize = "small" | "large";

export type MethodId = "dtf" | "embroidery" | "screen";

export type PrintMethod = {
  id: MethodId;
  name: string;
  note: string;
  /** Fewest pieces of one design this method is offered for. */
  min: number;
  perSide: Record<PrintSize, PriceRow>;
};

export const METHODS: Record<MethodId, PrintMethod> = {
  dtf: {
    id: "dtf",
    name: "DTF print",
    note: "Full colour. Good for photos, gradients and small orders.",
    min: 1,
    perSide: { small: [120, 95, 75, 60, 50], large: [200, 160, 130, 110, 95] },
  },
  embroidery: {
    id: "embroidery",
    name: "Embroidery",
    note: "Stitched thread. Good for simple logos and names.",
    min: 1,
    perSide: { small: [220, 180, 150, 125, 110], large: [600, 520, 450, 390, 340] },
  },
  screen: {
    id: "screen",
    name: "Screen print",
    note: "Solid colours at a lower price for larger orders.",
    min: 25,
    perSide: { small: [50, 50, 50, 50, 35], large: [70, 70, 70, 70, 50] },
  },
};

export type Quality = {
  id: string;
  name: string;
  /** Fabric weight in grams per square metre, where it applies. */
  gsm?: number;
  note: string;
  garment: PriceRow;
};

const q = (id: string, name: string, gsm: number | undefined, note: string, garment: PriceRow): Quality =>
  ({ id, name, gsm, note, garment });

/** Any number of qualities per product; most have three or four. */
export const QUALITIES: Record<string, Quality[]> = {
  "classic-t-shirt": [
    q("160", "Essential", 160, "Light, for one-day events", [299, 259, 229, 199, 175]),
    q("180", "Everyday", 180, "Mid-weight, for regular wear", [349, 299, 259, 229, 199]),
    q("210", "Premium", 210, "Thicker, holds its shape", [429, 369, 319, 285, 255]),
    q("240", "Heavyweight", 240, "Dense and structured", [499, 439, 389, 349, 315]),
  ],
  "polo-t-shirt": [
    q("200", "Essential", 200, "Light, for events", [449, 399, 359, 325, 289]),
    q("220", "Everyday", 220, "Mid-weight, for uniforms", [499, 449, 399, 365, 329]),
    q("240", "Premium", 240, "Thicker, with a firm collar", [599, 539, 489, 449, 409]),
  ],
  "pullover-hoodie": [
    q("280", "Essential", 280, "Light fleece, for mild days", [799, 729, 669, 619, 569]),
    q("320", "Everyday", 320, "Mid-weight, brushed inside", [899, 829, 759, 699, 649]),
    q("360", "Premium", 360, "Warm, with a fuller hood", [1099, 1019, 939, 869, 809]),
    q("400", "Heavyweight", 400, "The warmest and most structured", [1349, 1249, 1159, 1079, 999]),
  ],
  "crew-sweatshirt": [
    q("240", "Essential", 240, "Light, for layering", [649, 589, 539, 495, 455]),
    q("280", "Everyday", 280, "Mid-weight, brushed inside", [749, 679, 619, 575, 529]),
    q("320", "Premium", 320, "Warm, holds its shape", [899, 819, 749, 695, 645]),
  ],
  "baseball-cap": [
    q("twill", "Everyday", undefined, "Cotton twill", [199, 179, 159, 145, 129]),
    q("brushed", "Premium", undefined, "Brushed cotton with a firmer front", [279, 249, 225, 205, 189]),
  ],
  "cotton-tote-bag": [
    q("140", "Essential", 140, "Light, folds small", [149, 129, 109, 95, 85]),
    q("240", "Everyday", 240, "Sturdy, for daily use", [199, 175, 155, 139, 125]),
    q("340", "Premium", 340, "Heavy canvas, stands on its own", [289, 259, 235, 215, 195]),
  ],
};
