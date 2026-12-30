"use client";

import { Plus, Trash2 } from "lucide-react";
import type { PieceName } from "@/lib/cart";
import { MAX_DIRECT_QTY } from "@/lib/pricing";

/** One row per piece, for name badges, jerseys and welcome gifts. */
export function Names({ rows, sizes, onChange, onFocus }: {
  rows: PieceName[];
  sizes: string[];
  onChange: (rows: PieceName[]) => void;
  onFocus: (index: number) => void;
}) {
  const set = (i: number, patch: Partial<PieceName>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  /** A list copied from a sheet fills one row per line. A second column is read as the size. */
  const paste = (i: number, text: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const fresh = lines.map((line): PieceName => {
      const [name, size] = line.split(/\t|,/).map((x) => x.trim());
      return { name: name!.slice(0, 40), size: sizes.find((s) => s.toLowerCase() === size?.toLowerCase()) ?? rows[i]!.size };
    });
    onChange([...rows.slice(0, i), ...fresh, ...rows.slice(i + 1)].slice(0, MAX_DIRECT_QTY));
  };
  return (
    <div>
      <ul className="space-y-2">
        {rows.map((row, i) => (
          <li key={i} className="flex gap-2">
            <input
              className="field min-w-0 flex-1" aria-label={`Name on piece ${i + 1}`} placeholder={`Piece ${i + 1}`} maxLength={40} value={row.name}
              onFocus={() => onFocus(i)}
              onChange={(e) => set(i, { name: e.target.value })}
              onPaste={(e) => { const t = e.clipboardData.getData("text"); if (/\n/.test(t.trim())) { e.preventDefault(); paste(i, t); } }}
              onKeyDown={(e) => { if (e.key === "Enter" && i === rows.length - 1) onChange([...rows, { name: "", size: row.size }]); }}
            />
            {sizes.length > 1 && (
              <select aria-label={`Size of piece ${i + 1}`} className="field !w-20 px-2" value={row.size} onChange={(e) => set(i, { size: e.target.value })}>
                {sizes.map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
            <button type="button" aria-label={`Delete piece ${i + 1}`} disabled={rows.length === 1} onClick={() => onChange(rows.filter((_, n) => n !== i))} className="grid size-11 shrink-0 place-items-center self-center rounded-control hover:bg-soft disabled:text-ink/30">
              <Trash2 size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-quiet mt-3 w-full" disabled={rows.length >= MAX_DIRECT_QTY} onClick={() => onChange([...rows, { name: "", size: rows.at(-1)!.size }])}>
        <Plus size={18} aria-hidden /> Add a piece
      </button>
      <p className="mt-2 text-sm text-quiet">You can paste a whole column of names from a sheet{sizes.length > 1 ? ", with sizes in the next column" : ""}.</p>
    </div>
  );
}
