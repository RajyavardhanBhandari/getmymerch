// Customer reviews for the homepage. Add a real one, with the customer's permission, like this:
//   { words: "What they said.", name: "Who said it", about: "50 polo T-shirts" },
// The section stays off the live site until this list has something in it.

export type Review = { words: string; name: string; about: string };

export const REVIEWS: Review[] = [];

/** Placeholders for judging the layout. They say what they are, so nobody can take them for real. */
const SAMPLES: Review[] = [
  { words: "Sample card. A customer's words about how the print turned out go here.", name: "Customer name", about: "Product they ordered" },
  { words: "Sample card. A team's words about ordering many sizes at once go here.", name: "Customer name", about: "Team order" },
  { words: "Sample card. A short line fits too.", name: "Customer name", about: "Product they ordered" },
  { words: "Sample card. A customer's words about designing it themselves in the studio go here.", name: "Customer name", about: "Product they ordered" },
  { words: "Sample card. An office's words about its welcome kits go here.", name: "Customer name", about: "Welcome kits" },
];

/** Samples need NEXT_PUBLIC_SAMPLE_REVIEWS=1, which only previews set. Real reviews always win. */
export const reviewsToShow = (real: Review[], samplesOn: boolean) =>
  real.length ? { list: real, sample: false } : { list: samplesOn ? SAMPLES : [], sample: true };
