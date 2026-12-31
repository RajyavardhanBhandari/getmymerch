/** Keeps "T-shirt" on one line in large headings, where browsers would break it after the T. */
export const Keep = ({ text }: { text: string }) =>
  text.split(/(T-shirts?)/).map((part, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part));
