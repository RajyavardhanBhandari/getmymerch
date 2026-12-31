// PLACEHOLDER PRICES chosen by us, in rupees including GST. Replace before taking orders. This file is the whole price list and holds
// data only, so the admin panel can later edit the same rows in the database.
//
// Price of one piece = garment (by quality) + print (by method and print size, for each
// printed side). There is no separate setup charge. Both parts get cheaper as the quantity of one design goes up.

/** Quantity at which each price column starts. Every price row below has one figure per column. */
export const QTY_BREAKS = [1, 5, 10, 25, 50] as const;

/** PLACEHOLDER delivery charge in rupees, anywhere in India. Orders of `freeFrom` or more are delivered free. */
export const DELIVERY = { fee: 79, freeFrom: 1499 } as const;

export type PriceRow = readonly [number, number, number, number, number];

/** A print is small up to this area in square centimetres, about 10 × 10 cm. */
export const SMALL_PRINT_CM2 = 100;

export type PrintSize = "small" | "large";

export type MethodId = "dtf" | "embroidery" | "screen" | "uv" | "engraving";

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
  uv: {
    id: "uv",
    name: "UV print",
    note: "Full colour on hard surfaces. Good for logos and photos.",
    min: 1,
    perSide: { small: [90, 70, 55, 45, 35], large: [180, 145, 115, 95, 80] },
  },
  engraving: {
    id: "engraving",
    name: "Laser engraving",
    note: "Cut into the surface in one metal tone. It does not wear off.",
    min: 1,
    perSide: { small: [110, 85, 65, 50, 40], large: [190, 150, 120, 100, 85] },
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
  "ceramic-mug": [
    q("ceramic", "Everyday", undefined, "325 ml glazed ceramic", [179, 159, 139, 125, 109]),
    q("bone", "Premium", undefined, "325 ml, whiter glaze and a thicker wall", [249, 225, 199, 179, 159]),
  ],
  "steel-bottle": [
    q("single", "Essential", undefined, "750 ml, single wall", [349, 319, 285, 259, 235]),
    q("double", "Everyday", undefined, "500 ml, double wall, keeps drinks hot or cold", [549, 499, 459, 425, 389]),
    q("copper", "Premium", undefined, "500 ml, double wall with a copper layer", [749, 689, 639, 595, 549]),
  ],
  "travel-tumbler": [
    q("plastic", "Essential", undefined, "450 ml, steel outside, plastic inside", [299, 269, 245, 225, 199]),
    q("steel", "Everyday", undefined, "450 ml, steel inside and out", [449, 409, 375, 345, 315]),
  ],
  "hardcover-notebook": [
    q("70", "Essential", 70, "160 ruled pages", [199, 175, 155, 139, 125]),
    q("80", "Everyday", 80, "192 ruled pages, smoother paper", [279, 249, 225, 205, 185]),
    q("100", "Premium", 100, "192 thick pages that take ink well", [379, 345, 315, 289, 265]),
  ],
  "metal-pen": [
    q("ball", "Everyday", undefined, "Ballpoint, lacquered body, in a box", [149, 129, 109, 95, 85]),
    q("roller", "Premium", undefined, "Rollerball with more weight, in a box", [249, 225, 199, 179, 159]),
  ],
  "round-coaster": [
    q("mdf", "Essential", undefined, "Printed board with a cork base", [79, 69, 59, 49, 42]),
    q("ceramic", "Everyday", undefined, "Ceramic with a cork base", [119, 105, 95, 85, 75]),
  ],
  "desk-mat": [
    q("2", "Everyday", undefined, "2 mm cloth top, 60 × 30 cm", [299, 269, 239, 215, 195]),
    q("4", "Premium", undefined, "4 mm cushioned, 60 × 30 cm", [429, 389, 355, 325, 299]),
  ],
  "metal-keychain": [
    q("alloy", "Everyday", undefined, "Metal frame with a coloured face", [99, 85, 75, 65, 55]),
    q("brass", "Premium", undefined, "Heavier brass frame", [179, 159, 139, 125, 115]),
  ],
  "magnetic-name-badge": [
    q("standard", "Everyday", undefined, "Domed face, two magnets", [129, 109, 95, 85, 75]),
    q("wide", "Premium", undefined, "Metal rim, three magnets", [179, 159, 145, 129, 115]),
  ],
  "button-badge": [
    q("pin", "Everyday", undefined, "58 mm with a safety pin", [49, 39, 32, 26, 22]),
    q("magnet", "Premium", undefined, "58 mm with a magnet back", [79, 69, 59, 52, 46]),
  ],
};
