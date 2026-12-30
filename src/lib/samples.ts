import type { Art } from "./design";

// Sample words shown on products until the visitor adds their own artwork.

const words = (text: string, font: string, aspect: number, color = "auto"): Art => ({ type: "text", text, font, color, aspect });

export const SAMPLES: Record<string, { art: Art; colour: string }> = {
  "classic-t-shirt": { colour: "yellow", art: words("BATCH OF\n2027", "anton", 1.62) },
  "polo-t-shirt": { colour: "navy", art: words("Café\nMonsoon", "lobster", 1.55) },
  "pullover-hoodie": { colour: "black", art: words("chai first,\ncode later", "space", 2.4, "#FF6B35") },
  "crew-sweatshirt": { colour: "lavender", art: words("SUNDAY\nRUN CLUB", "archivo", 2.4) },
  "baseball-cap": { colour: "forest", art: words("NIGHT OWLS", "bebas", 3.5, "#F4B400") },
  "cotton-tote-bag": { colour: "natural", art: words("more books,\nplease", "playfair", 2.5) },
  "ceramic-mug": { colour: "orange", art: words("one more\nmeeting", "space", 2.2) },
  "steel-bottle": { colour: "blue", art: words("drink\nwater", "marker", 1.3) },
  "travel-tumbler": { colour: "forest", art: words("Monday", "pacifico", 1.9) },
  "hardcover-notebook": { colour: "maroon", art: words("big\nideas", "playfair", 1.3) },
  "metal-pen": { colour: "navy", art: words("Aarav Mehta", "inter", 5.6) },
  "round-coaster": { colour: "orange", art: words("chai\ngoes here", "lobster", 1.8) },
  "desk-mat": { colour: "navy", art: words("shift + enter", "space", 6, "#A9CBEA") },
  "metal-keychain": { colour: "white", art: words("GO", "anton", 0.95, "#FF6B35") },
  "magnetic-name-badge": { colour: "white", art: words("Kavya Rao", "space", 4.6) },
  "button-badge": { colour: "pink", art: words("hello", "pacifico", 1.4) },
};
