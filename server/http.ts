import { MAX_FILE_BYTES, fileType } from "../src/lib/file-type.ts";
import { ApiError } from "./errors.ts";

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function readJson(request: Request, max = 1_000_000): Promise<unknown> {
  const text = await request.text();
  if (text.length > max) throw new ApiError(413, "too_large", "This is too large to send.");
  try { return (text ? JSON.parse(text) : null) ?? {}; } catch { throw new ApiError(400, "bad_order", "The order could not be read. Try again."); }
}

export async function readPicture(request: Request, name: string) {
  const tooLarge = new ApiError(413, "too_large", `${name} is over 25 MB. Use a smaller file.`);
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_FILE_BYTES) throw tooLarge;
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_FILE_BYTES) throw tooLarge;
  const type = fileType(bytes, name);
  if (!type) throw new ApiError(415, "bad_file", `${name} is not a kind of picture we can print.`);
  return { bytes, type };
}

/** Customers' SVG files can hold scripts, so nothing here may ever open as a page of ours. */
export const asDownload = (body: ReadableStream | Blob) =>
  new Response(body, {
    headers: {
      "Content-Type": "application/octet-stream", "Content-Disposition": "attachment", "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'", "Cache-Control": "private, max-age=3600",
    },
  });
