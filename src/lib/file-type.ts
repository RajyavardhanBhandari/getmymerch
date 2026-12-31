// Shared by the upload check in the browser and the orders API.

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export type FileType = "image/png" | "image/jpeg" | "image/webp" | "image/svg+xml" | "application/pdf";

/** Checks the first bytes, because a file name or a type sent by a browser proves nothing. */
export function fileType(head: Uint8Array, name: string): FileType | null {
  const starts = (...bytes: number[]) => bytes.every((b, i) => head[i] === b);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  const text = new TextDecoder().decode(head.subarray(0, 1024));
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return "image/webp";
  // Illustrator (.ai) files are normally PDFs inside.
  if (text.includes("%PDF-")) return "application/pdf";
  if (/<svg[\s>]/i.test(text) || (/^\s*<\?xml/i.test(text) && /\.svg$/i.test(name))) return "image/svg+xml";
  return null;
}
