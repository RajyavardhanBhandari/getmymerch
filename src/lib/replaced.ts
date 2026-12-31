import type { Design } from "./design";

/** What the studio held for a product before another design was put there. Undo in the studio brings it back. */
export const replaced = new Map<string, Design>();
