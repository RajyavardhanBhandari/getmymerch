import type { GarmentKind, PrintArea, Side } from "./catalog.ts";

// SAMPLE DATA, like the catalogue. How far a print can reach on each product, and what gets in the way.
//
// `areas` in catalog.ts is the usual place for a print, and where new artwork lands. The surface here
// is everything around it that can be printed too. Boxes are [left, top, right, bottom] on the
// 1000-unit product picture. Products that are not listed can only be printed in their usual area.

type Box = readonly [number, number, number, number];
type Zone = { name: string; at: Box; /** Can be printed, but not across its edge. */ seam?: true };
type Surface = { at: Box; zones?: Zone[] };

/** The other side looks the same in a mirror, so it needs no pictures of its own. */
const SAME_BEHIND = new Set<GarmentKind>([
  "tote", "drawstring", "sleeve", "pouch", "cushion", "mug", "enamel", "bottle", "sipper", "flask", "tumbler", "notebook",
  "spiral", "penstand", "luggagetag", "idcard", "bucket", "beanie", "powerbank", "usb", "keychain", "umbrella",
]);

/** Clothes with a chest and a back, where people expect places such as “left chest”. */
const GARMENTS = new Set<GarmentKind>(["tee", "oversized", "longsleeve", "kids", "sweat", "hoodie", "polo", "ziphoodie"]);

const HOODIE_BACK: Surface = { at: [312, 360, 688, 806] };
const SURFACES: Partial<Record<GarmentKind, Partial<Record<Side, Surface>>>> = {
  tee: { front: { at: [278, 145, 730, 880] }, back: { at: [270, 145, 722, 885] } },
  oversized: { front: { at: [250, 200, 750, 868] }, back: { at: [250, 200, 752, 868] } },
  longsleeve: { front: { at: [322, 258, 678, 706] }, back: { at: [322, 262, 678, 706] } },
  kids: { front: { at: [234, 184, 730, 816] }, back: { at: [274, 184, 770, 816] } },
  sweat: { front: { at: [314, 270, 686, 730] }, back: { at: [322, 262, 678, 740] } },
  hoodie: { front: { at: [312, 360, 688, 806], zones: [{ name: "pocket", at: [400, 585, 600, 785], seam: true }] }, back: HOODIE_BACK },
  polo: {
    front: { at: [286, 150, 714, 898], zones: [{ name: "collar", at: [345, 100, 648, 195] }, { name: "buttons", at: [480, 195, 530, 340] }] },
    back: { at: [282, 155, 718, 896] },
  },
  ziphoodie: {
    front: {
      at: [320, 360, 680, 806],
      zones: [
        { name: "zip", at: [482, 340, 518, 830] }, { name: "pocket", at: [405, 585, 482, 785], seam: true },
        { name: "pocket", at: [518, 585, 597, 785], seam: true },
      ],
    },
    back: HOODIE_BACK,
  },
  cap: { front: { at: [250, 285, 750, 560] } },
  bucket: { front: { at: [290, 300, 710, 555] } },
  beanie: { front: { at: [240, 290, 780, 864], zones: [{ name: "fold", at: [200, 618, 820, 900], seam: true }] } },
  apron: {
    front: {
      at: [200, 205, 800, 935],
      zones: [{ name: "armhole", at: [180, 180, 374, 485] }, { name: "armhole", at: [626, 180, 820, 485] }, { name: "pocket", at: [350, 605, 645, 778], seam: true }],
    },
  },
  tote: { front: { at: [262, 434, 738, 925] } },
  backpack: { front: { at: [305, 215, 695, 870], zones: [{ name: "zip", at: [280, 500, 720, 610] }] } },
  drawstring: { front: { at: [198, 250, 802, 868] } },
  sleeve: { front: { at: [112, 250, 888, 770] } },
  pouch: { front: { at: [115, 320, 885, 768], zones: [{ name: "zip pull", at: [828, 300, 874, 376] }] } },
  cushion: { front: { at: [112, 112, 888, 888] } },
  mug: { front: { at: [188, 215, 622, 748] } },
  enamel: { front: { at: [185, 258, 648, 735] } },
  bottle: { front: { at: [390, 285, 610, 892] } },
  sipper: { front: { at: [398, 312, 602, 902] } },
  flask: { front: { at: [408, 292, 592, 880] } },
  tumbler: { front: { at: [356, 192, 644, 882] } },
  notebook: { front: { at: [240, 115, 676, 852] } },
  spiral: { front: { at: [268, 120, 780, 870] } },
  penstand: { front: { at: [330, 440, 670, 872] } },
  deskcal: { front: { at: [100, 250, 535, 775] } },
  luggagetag: { front: { at: [348, 476, 652, 890] } },
  powerbank: { front: { at: [336, 164, 664, 790] } },
};

const flip = ([l, t, r, b]: Box): Box => [1000 - r, t, 1000 - l, b];

/** The picture to show for a side, and whether to turn it round. */
export const pictureOf = (kind: GarmentKind, side: Side) =>
  side === "back" && SAME_BEHIND.has(kind) ? { side: "front" as const, flip: true } : { side, flip: false };

/** Adds the surface and the back to the usual print areas from the catalogue. */
export function withSurfaces(kind: GarmentKind, areas: Partial<Record<Side, PrintArea>>): Partial<Record<Side, PrintArea>> {
  const front = areas.front!;
  const mirrored = SAME_BEHIND.has(kind);
  const all = { front, ...(areas.back ? { back: areas.back } : mirrored && { back: { ...front, cx: 1000 - front.cx } }) };
  const out: Partial<Record<Side, PrintArea>> = {};
  for (const side of ["front", "back"] as const) {
    const area = all[side];
    if (!area) continue;
    const turned = side === "back" && mirrored;
    const surface = SURFACES[kind]?.[turned ? "front" : side];
    if (!surface) { out[side] = area; continue; }
    const mm = (box: Box) => {
      const [l, t, r, b] = turned ? flip(box) : box;
      const one = (n: number) => Math.round(n * 10) / 10;
      return { x: one((l - area.cx) / area.scale + area.w / 2), y: one((t - area.top) / area.scale), w: one((r - l) / area.scale), h: one((b - t) / area.scale) };
    };
    out[side] = { ...area, ...(GARMENTS.has(kind) && { garment: true }), full: mm(surface.at), ...(surface.zones && { zones: surface.zones.map((z) => ({ name: z.name, ...(z.seam && { seam: true }), ...mm(z.at) })) }) };
  }
  return out;
}
