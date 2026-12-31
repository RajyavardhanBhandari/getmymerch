import type { Category } from "./catalog.ts";

// Words for the page of each product type. Every page says something only true of its own products.

export type CategoryPage = { heading: string; title: string; description: string; intro: string; advice: { title: string; text: string }[] };

export const CATEGORY_PAGES: Record<Category, CategoryPage> = {
  "T-shirts and polos": {
    heading: "Custom T-shirts and polos",
    title: "Custom T-shirt and polo printing, from one piece | GetMyMerch",
    description: "Design classic, oversized, long-sleeve and kids T-shirts, or polos with a chest logo. Pick the fabric weight and print, and see the price before you order.",
    intro: "Everyday, oversized, long-sleeve and kids T-shirts, and polos for a neat chest logo.",
    advice: [
      { title: "Which fabric weight?", text: "160 gsm is light and suits a one-day event. 180 gsm is the usual choice for regular wear. 210 and 240 gsm feel thicker and hold their shape, which flatters a large print." },
      { title: "Print or embroidery?", text: "DTF print handles photos, gradients and any number of colours. Embroidery suits simple logos and names, and looks right on a polo. Screen print brings the price down on solid colours from 25 pieces." },
    ],
  },
  "Hoodies and sweatshirts": {
    heading: "Custom hoodies and sweatshirts",
    title: "Custom hoodies and sweatshirts with your design | GetMyMerch",
    description: "Pullover hoodies, zip hoodies and crew sweatshirts with your print or embroidery on the front and back. Compare fleece weights and prices online.",
    intro: "Pullover and zip hoodies, and a clean crew neck, with a large print area on the back.",
    advice: [
      { title: "Where the print fits", text: "A pullover has a pocket, so its front print sits above it and is wider than it is tall. The zip hoodie takes a small logo on the chest. Both leave the back free for the big design." },
      { title: "How warm should it be?", text: "Weights from 240 to 300 gsm suit mild evenings and layering. 360 gsm and above is for real winters and gives the hood more body." },
    ],
  },
  "Caps and aprons": {
    heading: "Custom caps, hats and aprons",
    title: "Custom caps, hats and aprons with your logo | GetMyMerch",
    description: "Baseball caps, bucket hats and beanies with embroidered logos, and work aprons for cafés, kitchens and stalls. Design yours online from one piece.",
    intro: "Baseball caps, bucket hats, beanies and work aprons, stitched or printed.",
    advice: [
      { title: "Keep cap designs short", text: "The front of a cap is about 10 cm wide and 5 cm tall. One word or a simple symbol reads well from across a room. Long lines and fine detail do not survive in thread." },
      { title: "Aprons take a bigger picture", text: "The chest of the apron holds a design up to 20 × 20 cm, so a full logo with a line of text has room." },
    ],
  },
  Bags: {
    heading: "Custom bags",
    title: "Custom tote bags, backpacks and pouches | GetMyMerch",
    description: "Print your logo on cotton totes, backpacks, drawstring bags, laptop sleeves and pouches. See your design on each bag, with prices from one piece.",
    intro: "Cotton totes, backpacks, drawstring bags, laptop sleeves and pouches.",
    advice: [
      { title: "For giveaways", text: "Drawstring bags and light cotton totes have the lowest prices of our bags, fold flat and leave a large area for a design." },
      { title: "For everyday use", text: "A backpack carries a smaller logo, about 15 cm wide, and embroidery suits it. The heavier canvas tote stands on its own and is the one people keep using." },
    ],
  },
  Drinkware: {
    heading: "Custom mugs, bottles and tumblers",
    title: "Custom mugs, bottles and tumblers with your logo | GetMyMerch",
    description: "Ceramic and enamel mugs, steel bottles, flasks, sippers and tumblers with your logo or name. Choose a full-colour print or laser engraving.",
    intro: "Mugs, steel bottles, flasks, sippers and tumblers, printed in colour or engraved.",
    advice: [
      { title: "Print or engraving?", text: "UV print keeps the colours of your logo and works on every mug and bottle here. Laser engraving cuts into the steel of bottles, flasks and tumblers in one metal tone, and does not wear off." },
      { title: "Names on each one", text: "Add a name to every piece in the studio, and paste the whole list from a sheet. Nobody picks up the wrong bottle again." },
    ],
  },
  "Desk and stationery": {
    heading: "Custom desk items and stationery",
    title: "Custom notebooks, pens, calendars and desk mats | GetMyMerch",
    description: "Notebooks, metal pens, calendars, coasters, desk mats and mouse pads with your logo or artwork. Design them online and see the price for any quantity.",
    intro: "Notebooks, pens, calendars, coasters, desk mats and mouse pads.",
    advice: [
      { title: "Small areas need simple designs", text: "A pen has a strip about 4 cm long, enough for a name or a short web address. Use the notebook cover or the desk mat when your artwork has detail." },
      { title: "Things that go well together", text: "A notebook and a pen make a tidy set for a workshop or a client. Design one, then carry the design over to the other in the studio." },
    ],
  },
  "Badges and keychains": {
    heading: "Custom badges, keychains and stickers",
    title: "Custom badges, keychains, ID cards and stickers | GetMyMerch",
    description: "Name badges, button badges, ID cards with lanyards, keychains, magnets, patches and sticker packs with your design, for staff, events and fans.",
    intro: "Name badges, ID cards, button badges, keychains, magnets, patches and stickers.",
    advice: [
      { title: "For staff", text: "The magnetic name badge leaves no hole in a shirt. An ID card on a lanyard has room for a logo and a large name. Both can carry a different name on each piece." },
      { title: "For handing out", text: "Button badges, magnets and stickers have some of the lowest prices in the shop, so they suit fests, launches and orders where everyone should get one." },
    ],
  },
  Tech: {
    heading: "Custom tech gifts",
    title: "Custom power banks, USB drives and chargers | GetMyMerch",
    description: "Power banks, USB drives, wireless chargers and phone stands with your logo printed or engraved. See your design and the price for your quantity.",
    intro: "Power banks, USB drives, wireless chargers and phone stands that carry your logo.",
    advice: [
      { title: "Pick by how it is used", text: "A power bank travels to meetings and is seen by other people. A wireless charger or phone stand stays on one desk and is seen by its owner all day." },
      { title: "Check the print area first", text: "A USB drive has room for a short logo and little else. The power bank takes an upright design more than 10 cm tall." },
    ],
  },
  "Home and gifts": {
    heading: "Custom gifts for home and work",
    title: "Custom gifts: cushions, frames, clocks and awards | GetMyMerch",
    description: "Cushions, framed prints, posters, wall clocks, umbrellas, award discs and joining kits with your photo, words or logo. One piece or many.",
    intro: "Cushions, framed prints, posters, clocks, umbrellas, awards and joining kits.",
    advice: [
      { title: "Using a photo", text: "Framed prints, posters and cushions are large, so start with the original photo from the camera or phone. A copy saved from a chat app is usually too small to print sharply." },
      { title: "Marking an achievement", text: "The award disc comes in a gift box and can carry a different name on each piece, with a colour print or an engraved finish." },
    ],
  },
};
