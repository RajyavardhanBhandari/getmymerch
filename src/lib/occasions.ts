// One page for each thing people search for, such as "custom T-shirts for events". They live at /custom/<slug>/.
//
// Google treats near-copies of one page as spam, so add a page only when it has its own advice, products and
// questions. Say only what the store really does. Prices are never typed here: the page works them out.

import type { Art } from "./design.ts";
import { METHODS } from "./price-list.ts";
import { MAX_DIRECT_QTY } from "./pricing.ts";

export type Occasion = {
  slug: string;
  /** Short name for links. */
  name: string;
  heading: string;
  title: string;
  description: string;
  lead: string;
  /** Best first. The first is the big picture and the button; the first three are priced. */
  products: { slug: string; why: string }[];
  sample: { art: Art; colour: string };
  /** Order sizes in the price table. */
  quantities: number[];
  advice: { title: string; text: string }[];
  questions: { q: string; a: string }[];
  related: string[];
};

const words = (text: string, font: string, aspect: number, color = "auto"): Art => ({ type: "text", text, font, color, aspect });
const SCREEN_MIN = METHODS.screen.min;

export const OCCASIONS: Occasion[] = [
  {
    slug: "t-shirts-for-events",
    name: "T-shirts for events",
    heading: "Custom T-shirts for events",
    title: "Custom T-shirts for events, with prices online | GetMyMerch",
    description: "Design event T-shirts for your crew, volunteers and guests. Mix sizes and colours in one order, compare print methods and see the price per piece.",
    lead: "Dress the crew, the volunteers and the guests in one design. Put it on a T-shirt, choose the sizes and see what the whole order costs.",
    products: [
      { slug: "classic-t-shirt", why: "The usual choice. 160 gsm is light enough for a full day on your feet." },
      { slug: "polo-t-shirt", why: "For hosts and the front desk, with a chest logo." },
      { slug: "baseball-cap", why: "Makes the crew easy to spot outdoors." },
      { slug: "id-card-holder", why: "Shows who is staff, with a name on each card." },
      { slug: "cotton-tote-bag", why: "Holds the schedule, the water and the freebies." },
      { slug: "button-badge", why: "A small thing every guest can take home." },
    ],
    sample: { colour: "blue", art: words("EVENT\nCREW", "anton", 1.25) },
    quantities: [5, 10, 25, 50],
    advice: [
      { title: "Give each role a colour", text: "Keep one design and change only the shirt: orange for volunteers, black for the technical crew, white for guests. Colours of the same design count together, so the price per piece still drops." },
      { title: "Put the useful part on the back", text: "At a crowded event people see backs, not chests. A large CREW or HELP DESK across the shoulders works harder than a second logo." },
      { title: "Choose the print by the design", text: `Photos and gradients need DTF print. A design in one or two solid colours can use screen print, which starts at ${SCREEN_MIN} pieces and costs less on each one.` },
      { title: "Collect sizes before you order", text: "Ask everyone for a chest measurement in centimetres and compare it with the size chart on the product page. If you must guess, order more M, L and XL than anything else, and keep two or three spare." },
    ],
    questions: [
      { q: "Can one order have different sizes and colours?", a: "Yes. Add any mix of sizes from XS to 4XL. All sizes and colours of the same design count towards the quantity price." },
      { q: "How many event T-shirts can I order online?", a: `From 1 to ${MAX_DIRECT_QTY} pieces of one design.` },
      { q: "Can the sponsors' logos go on the back?", a: "Yes. T-shirts print on both sides, almost from seam to seam. A second print adds to the price, and the studio shows how much before you add it to the cart." },
    ],
    related: ["college-fest-t-shirts", "sports-team-t-shirts", "company-t-shirts"],
  },
  {
    slug: "college-fest-t-shirts",
    name: "College fest and batch T-shirts",
    heading: "College fest and batch T-shirts",
    title: "College fest and batch T-shirts, design online | GetMyMerch",
    description: "Make T-shirts and hoodies for your fest, department or graduating batch. Add everyone's name, share the design with friends and see the price per head.",
    lead: "For the fest team, the department or the last semester together. Design it on your phone, share the picture with the group and split a price everyone can see.",
    products: [
      { slug: "oversized-t-shirt", why: "The boxy fit students ask for, with a big back print." },
      { slug: "classic-t-shirt", why: "Costs less, and still prints on both sides." },
      { slug: "pullover-hoodie", why: "For a batch hoodie people wear after college too." },
      { slug: "crew-sweatshirt", why: "A department name across the chest." },
      { slug: "sticker-pack", why: "Ten stickers of the fest logo for laptops and bottles." },
      { slug: "embroidered-patch", why: "Stitch it on a bag when the T-shirt retires." },
    ],
    sample: { colour: "maroon", art: words("BATCH OF\n2027", "anton", 1.62) },
    quantities: [5, 10, 25, 50],
    advice: [
      { title: "Names on the back", text: "Turn on a name for each piece in the studio, then paste the list from your sheet, with sizes in the next column. Shirts with different names still count as one design for the price." },
      { title: "Agree on the design first", text: "Save the picture from the studio and send it to the group. One round of comments on a picture saves twenty messages about fonts." },
      { title: "Keep it cheaper", text: "Print one side, choose 160 or 180 gsm, and collect everyone into one order. The price per piece drops at 5, 10, 25 and 50 pieces." },
      { title: "Get permission for the crest", text: "Most colleges have rules about their name and crest. Ask before printing them, or design around the batch or the fest instead." },
    ],
    questions: [
      { q: "Can every T-shirt have a different name or nickname?", a: "Yes. Type or paste one name for each piece in the studio, up to 40 characters. Each piece also has its own size." },
      { q: "Can some people get a hoodie and others a T-shirt?", a: "Yes. Make the design on one product and carry it over to the other. They are priced separately, each by its own quantity." },
      { q: "Do we need a designer?", a: "No. The studio has ready designs, fonts, curved text and icons. You can also upload a PDF, SVG, PNG or JPG that somebody in the batch has drawn." },
    ],
    related: ["t-shirts-for-events", "sports-team-t-shirts", "birthday-and-family-t-shirts"],
  },
  {
    slug: "company-t-shirts",
    name: "Company T-shirts with a logo",
    heading: "Company T-shirts with your logo",
    title: "Company T-shirts and polos with your logo | GetMyMerch",
    description: "Put your company logo on T-shirts, polos and hoodies for your team. Compare embroidery and print, choose the fabric weight and see the price per person.",
    lead: "Upload your logo once and see it on T-shirts, polos and hoodies. No sales call, and no phone number needed to see a price.",
    products: [
      { slug: "polo-t-shirt", why: "Smart enough for client visits, with an embroidered chest logo." },
      { slug: "classic-t-shirt", why: "For offsites, launches and everyday wear." },
      { slug: "zip-hoodie", why: "A small chest logo for cold offices." },
      { slug: "crew-sweatshirt", why: "Works over a shirt without looking like a uniform." },
      { slug: "backpack", why: "Carries a laptop, and the logo, on the way to work." },
      { slug: "magnetic-name-badge", why: "Names the team without a hole in the shirt." },
    ],
    sample: { colour: "navy", art: words("northwind", "space", 5.1) },
    quantities: [5, 10, 25, 50],
    advice: [
      { title: "Embroidery or print?", text: "An embroidered logo looks established and suits polos and hoodies. It needs a simple logo without tiny text. For gradients, fine lines or a large back print, choose DTF print." },
      { title: "Send the right logo file", text: "A PDF or SVG stays sharp at every size. If you only have a PNG or JPG, use the largest one. White backgrounds come off by themselves. A logo copied from an email signature is nearly always too small." },
      { title: "Keep the logo small", text: "A chest logo 8 to 10 cm wide gets worn on weekends. A logo across the whole front gets worn once. It also costs less, because prints up to about 10 × 10 cm use the lower print price." },
      { title: "Order one first", text: "Before buying for the whole office, order a single piece in the fabric you like. You will know the weight, the colour and the fit before you commit." },
    ],
    questions: [
      { q: "Is GST included in the price?", a: "Yes. Every price on the site includes GST." },
      { q: "Will the colour match our brand exactly?", a: "It will be close, but not guaranteed. Screens show light and fabric holds ink or thread, so order one piece first if the shade matters." },
      { q: "Can we order again for new joiners?", a: "Yes. Most print methods have no minimum, so you can order one or two later. The price per piece follows the size of each order." },
    ],
    related: ["employee-welcome-kits", "corporate-gifts", "t-shirts-for-events"],
  },
  {
    slug: "sports-team-t-shirts",
    name: "Sports team T-shirts",
    heading: "Sports team T-shirts with names",
    title: "Sports team T-shirts with player names | GetMyMerch",
    description: "Make T-shirts for your cricket, football or running group with a team logo in front and a different player name on each back. See the price per player.",
    lead: "A crest on the chest and a name on every back, for the Sunday cricket side, the office league or the running group.",
    products: [
      { slug: "classic-t-shirt", why: "Soft cotton in 14 colours, so you can match the team." },
      { slug: "kids-t-shirt", why: "For school teams, ages 2 to 12." },
      { slug: "sports-sipper", why: "A bottle with a name, so nobody shares by mistake." },
      { slug: "drawstring-bag", why: "Room for shoes, a towel and the team crest." },
      { slug: "baseball-cap", why: "Shade for long afternoons in the field." },
      { slug: "award-disc", why: "For player of the match." },
    ],
    sample: { colour: "forest", art: words("SUNDAY\nXI", "bebas", 1.35) },
    quantities: [5, 11, 25, 50],
    advice: [
      { title: "Adding player names", text: "Design the shirt with one name in place, then switch on a name for each piece. Type them or paste them from a sheet. To include a number, write it with the name, such as “KAVYA 7”." },
      { title: "Cotton or sports fabric?", text: "Our T-shirts are 100% cotton. They are comfortable for training, travel and supporters. Cotton holds sweat, so a team that plays hard matches in the heat may want polyester jerseys, which we do not sell yet." },
      { title: "Readable from the boundary", text: "Use one bold font, letters at least 5 cm tall and strong contrast with the shirt. White on forest green or navy reads well. Red on black does not." },
    ],
    questions: [
      { q: "Do different names make each shirt more expensive?", a: "No. Shirts that share a design count together for the quantity price, even with a different name on each one." },
      { q: "Can we order just 11?", a: "Yes. There is no minimum for DTF print or embroidery, so order the exact squad." },
      { q: "Can children's sizes be in the same order?", a: "Yes, in the same cart. The kids T-shirt is a separate product, so its quantity price is counted on its own." },
    ],
    related: ["t-shirts-for-events", "college-fest-t-shirts", "one-custom-t-shirt"],
  },
  {
    slug: "employee-welcome-kits",
    name: "Employee welcome kits",
    heading: "Employee welcome kits with your logo",
    title: "Employee welcome kits and joining kits | GetMyMerch",
    description: "Build a joining kit with your logo: a ready box, or your own mix of T-shirt, bottle, notebook, pen and bag. See the price for each new joiner.",
    lead: "A first day goes better with something on the desk. Start with a ready box, or build your own kit and carry one logo across every piece.",
    products: [
      { slug: "joining-kit", why: "A printed box with a bottle, mug, notebook and pen inside." },
      { slug: "hardcover-notebook", why: "Used from the first meeting." },
      { slug: "steel-bottle", why: "Engrave a name so it stays with its owner." },
      { slug: "classic-t-shirt", why: "Ask for the size in the offer email." },
      { slug: "backpack", why: "For teams that travel or work from two places." },
      { slug: "id-card-holder", why: "Needed on day one anyway." },
    ],
    sample: { colour: "blue", art: words("Welcome aboard", "lobster", 4.6) },
    quantities: [1, 5, 10, 25],
    advice: [
      { title: "Ready box or your own mix?", text: "The ready kit puts your print on the lid. If you want your logo on the items themselves, add them one by one: the studio moves your design from the first product to the next and fits it to each." },
      { title: "Fewer, better things", text: "Three things people use every day beat eight that stay in a drawer. A bottle, a notebook and one good T-shirt cover most teams." },
      { title: "Plan for people who join later", text: "Keep a few kits without names for sudden joiners. Order the T-shirts separately, once you know the size." },
    ],
    questions: [
      { q: "Can I order one kit to try?", a: "Yes. The kit has no minimum. One kit costs more than one of ten, and the table on this page shows the difference." },
      { q: "Can each kit have the new joiner's name on it?", a: "Yes. Turn on a name for each piece while designing the lid, the bottle or the notebook." },
      { q: "What is inside the ready kit?", a: "A bottle, a mug, a notebook and a pen in a rigid card box. The premium version adds a T-shirt and a cap." },
    ],
    related: ["company-t-shirts", "corporate-gifts", "t-shirts-for-events"],
  },
  {
    slug: "corporate-gifts",
    name: "Corporate gifts",
    heading: "Corporate gifts with your logo",
    title: "Corporate gifts with your logo, priced online | GetMyMerch",
    description: "Gifts for clients, partners and employees: engraved pens, steel bottles, notebooks, power banks and awards. Add your logo and compare prices by quantity.",
    lead: "For clients, partners and the people who did the work. Add your logo, compare gifts side by side and stay inside the budget.",
    products: [
      { slug: "metal-pen", why: "Comes in a box, engraved with a name or a logo." },
      { slug: "vacuum-flask", why: "The lid is the cup. Good for people who travel." },
      { slug: "power-bank", why: "Useful to everyone, whatever they do." },
      { slug: "desk-calendar", why: "In view all year, so it suits December and January." },
      { slug: "award-disc", why: "For work anniversaries and annual days." },
      { slug: "wireless-charger", why: "Stays on the desk with your logo in the middle." },
    ],
    sample: { colour: "black", art: words("Meridian & Co", "playfair", 6.2) },
    quantities: [5, 10, 25, 50],
    advice: [
      { title: "Set the budget per person first", text: "Then sort the shop by price. Leave room for the print, which is already included in the prices you see here, and for delivery, which the cart shows." },
      { title: "Their name beats your logo", text: "A pen with the client's own name gets kept. Put your logo somewhere quieter, such as a card in the box." },
      { title: "Engraving for things that last", text: "On steel and metal, laser engraving does not fade or peel. It comes in one metal tone, so use the plain version of your logo." },
      { title: "Diwali and new year", text: "Everyone orders in the same few weeks. Finish the design a month early, order one sample, and add the rest once you have seen it." },
    ],
    questions: [
      { q: "Is there a minimum order for corporate gifts?", a: "No. Print and engraving on these gifts start at one piece, and the price per piece drops at 5, 10, 25 and 50." },
      { q: "Can I put a different name on every gift?", a: "Yes. Paste the list of names in the studio and each piece gets its own." },
      { q: "Which gifts can be engraved?", a: "Steel bottles, flasks and tumblers, metal pens, power banks, USB drives, keychains, hardcover notebooks and award discs, among others. The product page lists the methods for each." },
    ],
    related: ["employee-welcome-kits", "company-t-shirts", "personalised-gifts"],
  },
  {
    slug: "cafe-and-restaurant-uniforms",
    name: "Café and restaurant uniforms",
    heading: "Café and restaurant uniforms",
    title: "Café and restaurant uniforms with your logo | GetMyMerch",
    description: "Aprons, polos, caps and name badges with your café or restaurant logo. Start with one set for a small team and add more when you hire.",
    lead: "Aprons, polos, caps and badges that make a small team look like one. Order for three people today and add a fourth when you hire.",
    products: [
      { slug: "work-apron", why: "A front pocket, long ties and a 20 cm logo." },
      { slug: "polo-t-shirt", why: "Dark colours hide coffee better." },
      { slug: "baseball-cap", why: "Keeps hair back, with a stitched logo." },
      { slug: "magnetic-name-badge", why: "Guests ask for people by name." },
      { slug: "round-coaster", why: "Your logo under every cup." },
      { slug: "ceramic-mug", why: "Serve in it, and sell it at the counter." },
    ],
    sample: { colour: "forest", art: words("The Daily\nLoaf", "lobster", 1.7) },
    quantities: [1, 5, 10, 25],
    advice: [
      { title: "How many of each?", text: "Two aprons and two or three shirts a person lets one set be washed while the other is worn. Badges and caps need one each, plus a spare." },
      { title: "Make it survive the wash", text: "Embroidery takes frequent washing best and suits an apron or polo logo. For a printed design, wash cold and inside out, and never iron on the print." },
      { title: "Colours for a kitchen", text: "Black, navy, forest green and maroon forgive stains. Natural and white look fresh at the counter but show everything." },
    ],
    questions: [
      { q: "Can I order uniforms for only three people?", a: "Yes. Embroidery and DTF print have no minimum." },
      { q: "Does the apron come in different sizes?", a: "No. It is one size, 66 × 81 cm, with long ties." },
      { q: "Can the same logo go on aprons, caps and badges?", a: "Yes. Design one, then carry it over to the next product. The studio fits it to each print area." },
    ],
    related: ["company-t-shirts", "corporate-gifts", "one-custom-t-shirt"],
  },
  {
    slug: "birthday-and-family-t-shirts",
    name: "Birthday and family T-shirts",
    heading: "Birthday and family trip T-shirts",
    title: "Birthday, family and group trip T-shirts | GetMyMerch",
    description: "Matching T-shirts for birthdays, family trips, reunions and bachelor parties, in adult and kids sizes, with a different name on each one if you like.",
    lead: "Matching T-shirts for the birthday, the reunion or the trip that finally left the group chat, from toddlers to grandparents.",
    products: [
      { slug: "classic-t-shirt", why: "Adults, from XS to 4XL." },
      { slug: "kids-t-shirt", why: "Ages 2 to 12, in the same colours." },
      { slug: "bucket-hat", why: "For the beach half of the trip." },
      { slug: "button-badge", why: "One for every guest at the party." },
      { slug: "luggage-tag", why: "Finds the right bag at the airport." },
      { slug: "framed-print", why: "The group photo, once you are home." },
    ],
    sample: { colour: "yellow", art: words("Goa,\nfinally", "pacifico", 1.7) },
    quantities: [1, 5, 10, 25],
    advice: [
      { title: "Matching adults and children", text: "Navy, white, yellow, sky blue, pink, red, orange, lavender, royal blue and forest green come in both adult and kids T-shirts. Make the adult design first and carry it over." },
      { title: "One line, one joke", text: "A place, a year and one line people will still laugh at next year. Put roles such as “Navigator” or “Snacks” on the back as each person's name." },
      { title: "Is it a surprise?", text: "Borrow a T-shirt that fits them, measure it flat across the chest and double it. Compare that with the size chart, and go one size up if you are between two." },
    ],
    questions: [
      { q: "Can I order one birthday T-shirt?", a: "Yes. One piece is fine, and costs more than each piece of a larger order." },
      { q: "Can I print a photo?", a: "Yes. DTF print handles photos. Use the original from your phone, because copies sent through chat apps lose detail." },
      { q: "Do adult and kids T-shirts share the lower price?", a: "No. They are separate products, so each counts its own quantity." },
    ],
    related: ["personalised-gifts", "one-custom-t-shirt", "college-fest-t-shirts"],
  },
  {
    slug: "personalised-gifts",
    name: "Personalised gifts",
    heading: "Personalised gifts, from one piece",
    title: "Personalised gifts with a name or photo | GetMyMerch",
    description: "Put a name, a photo or a private joke on a mug, cushion, frame, clock or keychain. Design a personalised gift online and order just one.",
    lead: "A name, a photo or a joke only two people understand. Put it on something they will use, and order just the one.",
    products: [
      { slug: "ceramic-mug", why: "The safe choice, and used every morning." },
      { slug: "cushion", why: "Big enough for a photo of the dog." },
      { slug: "framed-print", why: "Ready to hang when it arrives." },
      { slug: "metal-keychain", why: "Small, engraved and always with them." },
      { slug: "wall-clock", why: "For a new home." },
      { slug: "canvas-pouch", why: "A gift that also wraps another gift." },
    ],
    sample: { colour: "sky", art: words("one more\nchapter", "playfair", 1.9) },
    quantities: [1, 5, 10],
    advice: [
      { title: "Pick the photo before the product", text: "A tall photo suits a frame or a poster. A square crop suits a cushion or a clock. Faces should not sit at the very edge." },
      { title: "Words that age well", text: "Dates, places and nicknames last longer than slogans. Read it aloud once and check the spelling of the name." },
      { title: "Check the size on the page", text: "Every product page gives the largest print in centimetres. Hold a ruler up and you will know if the text is too small." },
    ],
    questions: [
      { q: "Can I order a single gift?", a: "Yes. Everything on this page can be ordered as one piece." },
      { q: "How good must my photo be?", a: "For a mug, almost any phone photo works. For a frame or a cushion, use the original file and not a screenshot. The studio warns you when a picture is too small." },
      { q: "Can I see the gift before I pay?", a: "Yes. The studio shows your design on the product at its real position and size, with no account needed." },
    ],
    related: ["birthday-and-family-t-shirts", "one-custom-t-shirt", "corporate-gifts"],
  },
  {
    slug: "one-custom-t-shirt",
    name: "One custom T-shirt, no minimum",
    heading: "Print one custom T-shirt, no minimum",
    title: "Print a single custom T-shirt, no minimum | GetMyMerch",
    description: "Order just one custom T-shirt with your own design, photo or text. Choose the fabric and colour, see it on the shirt, and know the price first.",
    lead: "One idea, one shirt. Upload a picture or type a few words, choose from 14 colours and see the full price before you decide.",
    products: [
      { slug: "classic-t-shirt", why: "14 colours and four fabric weights." },
      { slug: "oversized-t-shirt", why: "For artwork that fills the back." },
      { slug: "long-sleeve-t-shirt", why: "The same print, with ribbed cuffs." },
      { slug: "crew-sweatshirt", why: "When a T-shirt is not warm enough." },
    ],
    sample: { colour: "white", art: words("it made\nsense at 2am", "marker", 1.9) },
    quantities: [1, 5, 10, 25],
    advice: [
      { title: "Why one costs more", text: "Setting up a print takes the same effort for one shirt as for ten. One piece carries all of it. If a friend wants the same design, the price per piece starts dropping at five." },
      { title: "Use DTF for a single piece", text: `It has no minimum and prints any number of colours. Screen print starts at ${SCREEN_MIN} pieces, so it is not offered for one.` },
      { title: "Make the picture big enough", text: "For a print 30 cm wide, aim for a picture at least 2,400 pixels across. Text and icons made in the studio are always sharp." },
      { title: "Print only what is yours", text: "Your own drawing, photo or words are fine. Film characters, club crests and brand logos belong to someone else unless you have permission." },
    ],
    questions: [
      { q: "Is there really no minimum?", a: "Yes. DTF print and embroidery both start at one T-shirt." },
      { q: "Can I print on the front and the back?", a: "Yes. The second side adds to the price, and the studio shows the new total straight away." },
      { q: "Can I use this to test a design I want to sell?", a: "Yes. Order one, wear it, wash it a few times, then order more of the same design at the lower price." },
    ],
    related: ["birthday-and-family-t-shirts", "personalised-gifts", "t-shirts-for-events"],
  },
];

export const occasionPath = (slug: string) => `/custom/${slug}/`;
export const getOccasion = (slug: string) => OCCASIONS.find((o) => o.slug === slug);
/** Pages that recommend a product, for a link back from it. */
export const occasionsFor = (product: string) => OCCASIONS.filter((o) => o.products.some((p) => p.slug === product));
