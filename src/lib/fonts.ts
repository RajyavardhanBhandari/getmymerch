import {
  Anton, Archivo_Black, Baloo_2, Bebas_Neue, Caveat, Inter, Lobster, Pacifico,
  Permanent_Marker, Playfair_Display, Rubik_Mono_One, Space_Grotesk,
} from "next/font/google";

// Brand fonts load with every page. Design fonts download only when a design uses them.
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
export const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });

const anton = Anton({ subsets: ["latin"], weight: "400", preload: false });
const archivo = Archivo_Black({ subsets: ["latin"], weight: "400", preload: false });
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], weight: "700", preload: false });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", preload: false });
const caveat = Caveat({ subsets: ["latin"], weight: "700", preload: false });
const lobster = Lobster({ subsets: ["latin"], weight: "400", preload: false });
const pacifico = Pacifico({ subsets: ["latin"], weight: "400", preload: false });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], weight: "800", preload: false });
const rubik = Rubik_Mono_One({ subsets: ["latin"], weight: "400", preload: false });

/** `line` is the line height; scripts with tall marks need more so nothing leaves the print area. */
export type DesignFont = { id: string; name: string; family: string; weight: number; line: number };

const font = (id: string, name: string, family: string, weight = 400, line = 1.08): DesignFont => ({ id, name, family, weight, line });

export const DESIGN_FONTS: DesignFont[] = [
  font("space", "Space Grotesk", spaceGrotesk.style.fontFamily, 700),
  font("inter", "Inter", inter.style.fontFamily, 700),
  font("bebas", "Bebas Neue", bebas.style.fontFamily),
  font("anton", "Anton", anton.style.fontFamily),
  font("archivo", "Archivo Black", archivo.style.fontFamily),
  font("baloo", "Baloo (हिन्दी)", baloo.style.fontFamily, 700, 1.45),
  font("playfair", "Playfair", playfair.style.fontFamily, 800),
  font("lobster", "Lobster", lobster.style.fontFamily, 400, 1.2),
  font("pacifico", "Pacifico", pacifico.style.fontFamily, 400, 1.6),
  font("caveat", "Caveat", caveat.style.fontFamily, 700),
  font("marker", "Marker", marker.style.fontFamily),
  font("rubik", "Rubik Mono", rubik.style.fontFamily),
];

export const getFont = (id: string) => DESIGN_FONTS.find((f) => f.id === id) ?? DESIGN_FONTS[0]!;
