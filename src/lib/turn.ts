// The turning T-shirt on the homepage is a set of pictures, one for each step of a full turn.
export const TURN_FRAMES = 40;

/** The loaded frame nearest to a position, counted in turns. -1 when nothing has loaded. */
export function frameAt(turns: number, loaded: (i: number) => boolean) {
  const want = Math.round(turns * TURN_FRAMES);
  for (let off = 0; off <= TURN_FRAMES / 2; off++)
    for (const n of [want - off, want + off]) {
      const i = ((n % TURN_FRAMES) + TURN_FRAMES) % TURN_FRAMES;
      if (loaded(i)) return i;
    }
  return -1;
}

/** Every eighth frame first, then the gaps, so a slow connection still sees a full turn early. */
export function loadOrder(count: number) {
  const order: number[] = [];
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
  return order;
}
