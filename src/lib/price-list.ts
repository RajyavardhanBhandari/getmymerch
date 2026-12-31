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

/** A print is large up to this area, about 30 × 50 cm. Anything bigger is full size. */
export const LARGE_PRINT_CM2 = 1500;

export type PrintSize = "small" | "large" | "full";

export type MethodId = "dtf" | "embroidery" | "screen" | "uv" | "engraving";

export type PrintMethod = {
  id: MethodId;
  name: string;
  note: string;
  /** Fewest pieces of one design this method is offered for. */
  min: number;
  /** Largest single print in square centimetres, where the machine sets a limit. */
  max?: number;
  perSide: Record<PrintSize, PriceRow>;
};

export const METHODS: Record<MethodId, PrintMethod> = {
  dtf: {
    id: "dtf",
    name: "DTF print",
    note: "Full colour. Good for photos, gradients and small orders.",
    min: 1,
    perSide: { small: [120, 95, 75, 60, 50], large: [200, 160, 130, 110, 95], full: [340, 280, 235, 200, 175] },
  },
  embroidery: {
    id: "embroidery",
    name: "Embroidery",
    note: "Stitched thread. Good for simple logos and names.",
    min: 1,
    max: 1200,
    perSide: { small: [220, 180, 150, 125, 110], large: [600, 520, 450, 390, 340], full: [1500, 1350, 1200, 1080, 960] },
  },
  screen: {
    id: "screen",
    name: "Screen print",
    note: "Solid colours at a lower price for larger orders.",
    min: 25,
    perSide: { small: [50, 50, 50, 50, 35], large: [70, 70, 70, 70, 50], full: [130, 130, 130, 130, 95] },
  },
  uv: {
    id: "uv",
    name: "UV print",
    note: "Full colour on hard surfaces. Good for logos and photos.",
    min: 1,
    perSide: { small: [90, 70, 55, 45, 35], large: [180, 145, 115, 95, 80], full: [320, 260, 210, 175, 150] },
  },
  engraving: {
    id: "engraving",
    name: "Laser engraving",
    note: "Cut into the surface in one metal tone. It does not wear off.",
    min: 1,
    perSide: { small: [110, 85, 65, 50, 40], large: [190, 150, 120, 100, 85], full: [340, 270, 220, 185, 160] },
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
  "oversized-t-shirt": [
    q("200", "Everyday", 200, "Soft, with a loose drape", [449, 389, 349, 315, 285]),
    q("240", "Premium", 240, "Heavy cotton that holds the boxy shape", [549, 489, 439, 399, 365]),
  ],
  "long-sleeve-t-shirt": [
    q("180", "Everyday", 180, "Mid-weight, for regular wear", [429, 379, 339, 305, 275]),
    q("210", "Premium", 210, "Thicker, holds its shape", [519, 459, 415, 375, 345]),
  ],
  "kids-t-shirt": [
    q("160", "Essential", 160, "Light and soft", [249, 215, 189, 169, 149]),
    q("180", "Everyday", 180, "Mid-weight, takes many washes", [289, 249, 219, 195, 175]),
  ],
  "zip-hoodie": [
    q("300", "Everyday", 300, "Mid-weight, brushed inside", [999, 929, 859, 799, 749]),
    q("360", "Premium", 360, "Warm, with a heavier zip", [1249, 1159, 1079, 999, 939]),
  ],
  "bucket-hat": [
    q("twill", "Everyday", undefined, "Cotton twill", [249, 225, 199, 179, 159]),
    q("reversible", "Premium", undefined, "Two layers, reversible", [349, 315, 285, 259, 239]),
  ],
  "knitted-beanie": [
    q("acrylic", "Everyday", undefined, "Soft acrylic knit", [249, 225, 199, 179, 159]),
    q("wool", "Premium", undefined, "Wool blend, warmer", [399, 365, 335, 309, 285]),
  ],
  "work-apron": [
    q("220", "Everyday", 220, "Cotton twill, one pocket", [349, 309, 279, 249, 225]),
    q("300", "Premium", 300, "Heavy canvas with thicker ties", [499, 449, 409, 375, 345]),
  ],
  "backpack": [
    q("day", "Everyday", undefined, "20 litres, one front pocket", [799, 739, 679, 629, 579]),
    q("work", "Premium", undefined, "26 litres, padded laptop section", [1299, 1199, 1119, 1049, 979]),
  ],
  "drawstring-bag": [
    q("210d", "Essential", undefined, "Light woven polyester", [129, 109, 95, 82, 72]),
    q("420d", "Everyday", undefined, "Thicker weave, metal eyelets", [179, 155, 139, 125, 112]),
  ],
  "laptop-sleeve": [
    q("3", "Everyday", undefined, "3 mm neoprene", [399, 359, 325, 295, 269]),
    q("5", "Premium", undefined, "5 mm neoprene with a soft lining", [549, 499, 459, 425, 389]),
  ],
  "canvas-pouch": [
    q("280", "Everyday", 280, "Cotton canvas, unlined", [169, 149, 129, 115, 99]),
    q("340", "Premium", 340, "Heavy canvas with a lining", [239, 215, 195, 175, 159]),
  ],
  "enamel-mug": [
    q("enamel", "Everyday", undefined, "350 ml, two coats of enamel", [279, 249, 225, 199, 179]),
  ],
  "sports-sipper": [
    q("650", "Everyday", undefined, "650 ml, push-pull cap", [199, 175, 155, 139, 125]),
    q("insulated", "Premium", undefined, "600 ml, double wall, keeps water cool", [349, 315, 285, 259, 235]),
  ],
  "vacuum-flask": [
    q("500", "Everyday", undefined, "500 ml, double wall steel", [649, 599, 549, 509, 469]),
    q("750", "Premium", undefined, "750 ml, double wall steel", [849, 789, 729, 679, 629]),
  ],
  "spiral-notebook": [
    q("70", "Everyday", 70, "160 ruled pages", [149, 129, 115, 99, 89]),
    q("90", "Premium", 90, "200 thicker pages", [219, 195, 175, 159, 145]),
  ],
  "pen-stand": [
    q("steel", "Everyday", undefined, "Powder-coated steel, wooden foot", [249, 219, 195, 175, 159]),
  ],
  "desk-calendar": [
    q("250", "Everyday", 250, "13 matt pages on a card stand", [199, 169, 145, 125, 109]),
    q("300", "Premium", 300, "13 thicker pages, stiffer stand", [279, 245, 215, 189, 169]),
  ],
  "infinity-calendar": [
    q("wood", "Everyday", undefined, "Painted wood blocks", [449, 409, 369, 335, 305]),
  ],
  "mouse-pad": [
    q("3", "Everyday", undefined, "3 mm rubber base", [149, 129, 109, 95, 85]),
    q("5", "Premium", undefined, "5 mm base with a softer feel", [219, 195, 175, 155, 139]),
  ],
  "id-card-holder": [
    q("standard", "Everyday", undefined, "Rigid holder, plain lanyard, printed card", [99, 85, 69, 59, 49]),
  ],
  "fridge-magnet": [
    q("flexi", "Essential", undefined, "Thin flexible magnet", [59, 49, 39, 32, 27]),
    q("domed", "Everyday", undefined, "Domed glossy face, stronger hold", [89, 75, 65, 55, 48]),
  ],
  "bottle-opener": [
    q("steel", "Everyday", undefined, "Stainless steel with a coloured face", [149, 129, 115, 99, 89]),
  ],
  "luggage-tag": [
    q("pu", "Everyday", undefined, "Faux leather with a name card", [149, 129, 115, 99, 89]),
    q("leather", "Premium", undefined, "Real leather, ages well", [299, 269, 245, 225, 205]),
  ],
  "embroidered-patch": [
    q("iron", "Everyday", undefined, "Twill base, iron-on back", [79, 65, 55, 45, 39]),
  ],
  "sticker-pack": [
    q("vinyl", "Everyday", undefined, "10 glossy vinyl stickers", [99, 85, 69, 59, 49]),
    q("holo", "Premium", undefined, "10 stickers with a holographic finish", [159, 139, 119, 105, 95]),
  ],
  "power-bank": [
    q("5000", "Essential", undefined, "5,000 mAh", [699, 649, 599, 559, 519]),
    q("10000", "Everyday", undefined, "10,000 mAh", [999, 929, 869, 819, 769]),
  ],
  "usb-drive": [
    q("16", "Essential", undefined, "16 GB", [329, 299, 269, 245, 225]),
    q("32", "Everyday", undefined, "32 GB", [399, 365, 335, 309, 285]),
    q("64", "Premium", undefined, "64 GB", [549, 509, 469, 439, 409]),
  ],
  "wireless-charger": [
    q("10", "Everyday", undefined, "10 W, USB-C cable", [599, 549, 499, 459, 425]),
    q("15", "Premium", undefined, "15 W, metal body", [849, 789, 729, 679, 629]),
  ],
  "phone-stand": [
    q("alu", "Everyday", undefined, "Coated aluminium, rubber feet", [299, 269, 239, 215, 195]),
  ],
  "joining-kit": [
    q("starter", "Everyday", undefined, "Box, bottle, mug, notebook and pen", [1199, 1129, 1059, 999, 939]),
    q("plus", "Premium", undefined, "The same, plus a T-shirt and a cap", [1699, 1599, 1499, 1419, 1339]),
  ],
  "cushion": [
    q("poly", "Everyday", undefined, "40 × 40 cm with filler", [299, 269, 239, 215, 195]),
    q("linen", "Premium", undefined, "Linen blend cover, fuller filler", [449, 409, 369, 339, 309]),
  ],
  "framed-print": [
    q("a4", "Everyday", undefined, "Black wood frame with a clear front", [449, 409, 369, 335, 305]),
  ],
  "hanging-poster": [
    q("200", "Everyday", 200, "Matt paper with wooden bars", [349, 309, 279, 249, 225]),
  ],
  "wall-clock": [
    q("28", "Everyday", undefined, "28 cm, silent movement", [499, 449, 409, 375, 345]),
  ],
  "umbrella": [
    q("manual", "Everyday", undefined, "Steel frame, opens by hand", [499, 449, 409, 375, 345]),
    q("auto", "Premium", undefined, "Fibreglass ribs, opens at a button", [749, 689, 639, 595, 549]),
  ],
  "award-disc": [
    q("disc", "Everyday", undefined, "Metal ring on a black base, gift box", [599, 549, 499, 459, 425]),
  ],
};
