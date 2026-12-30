"use client";

import {
  AlignCenterVertical, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Copy,
  Redo2, Trash2, Type, Undo2, ZoomIn, ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PRODUCTS, getColour, sidesOf, type Product, type Side } from "@/lib/catalog";
import { addToCart, groupQty } from "@/lib/cart";
import {
  EMPTY_DESIGN, artToLayer, designKey, inkFor, keepInside, maxWidthAt, newId, placeAt, presetsFor,
  printDpi, printSizes, qualityOf, type Design, type ImageLayer, type Layer, type TextLayer,
} from "@/lib/design";
import { DESIGN_FONTS, getFont } from "@/lib/fonts";
import { removeBackground } from "@/lib/images";
import { MAX_DIRECT_QTY, countPieces, formatPrice, nextBreak, resolveOptions, unitPrice, type Options, type Sizes } from "@/lib/pricing";
import { getState, update, useStore } from "@/lib/store";
import { textAspect } from "@/lib/text";
import { UploadButton, artFromUpload, useUpload } from "../ArtworkField";
import { OptionCards, describeOptions } from "../OptionCards";
import { ProductPreview } from "../ProductPreview";
import { SizeGrid } from "../SizeGrid";
import { Swatches } from "../Swatches";
import { Stage } from "./Stage";

const STEPS = ["Product", "Artwork", "Place", "Sizes", "Review"] as const;
const INKS = [
  ["#111111", "Black"], ["#FFFFFF", "White"], ["#FF6B35", "Orange"], ["#2563EB", "Blue"],
  ["#B7F34A", "Lime"], ["#D62839", "Red"], ["#F4B400", "Yellow"], ["#0F7B5F", "Green"],
] as const;

export function Studio({ product }: { product: Product }) {
  const ready = useStore((s) => s.ready);
  if (!ready) return <p className="wrap py-20 text-quiet">Opening the studio…</p>;
  return <Editor product={product} />;
}

function startingDesign(product: Product): Design {
  const { designs, art } = getState();
  const saved = designs[product.slug];
  if (saved) return saved;
  return art ? { ...EMPTY_DESIGN, front: [artToLayer(art, product.areas.front!)] } : EMPTY_DESIGN;
}

function Editor({ product }: { product: Product }) {
  const router = useRouter();
  const [design, setDesign] = useState(() => startingDesign(product));
  const [past, setPast] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [side, setSide] = useState<Side>("front");
  const [selectedId, setSelectedId] = useState<string | null>(() => design.front[0]?.id ?? null);
  const [step, setStep] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [sizes, setSizes] = useState<Sizes>({});
  const [confirmed, setConfirmed] = useState(false);
  const [added, setAdded] = useState<{ pieces: number; colour: string } | null>(null);
  const beforeDrag = useRef<Design | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const colour = useStore((s) => s.colours[product.slug]) ?? product.colours[0]!.id;
  const artworks = useStore((s) => s.artworks);
  const picked = useStore((s) => s.options[product.slug]);
  const cart = useStore((s) => s.cart);

  const area = product.areas[side]!;
  const layers = design[side];
  const selected = layers.find((l) => l.id === selectedId);
  const prints = printSizes(design);
  const sides = prints.length;
  const pieces = countPieces(sizes);
  const { quality, method } = resolveOptions(product, picked);
  const options: Options = { quality: quality.id, method: method.id };
  const key = designKey(product, design, options);
  const inCart = groupQty(cart, key);
  const { garment, print, unit } = unitPrice(product, options, pieces + inCart, prints);
  const next = nextBreak(product, options, pieces + inCart, prints);
  const short = method.min - pieces - inCart;
  const overLimit = pieces + inCart > MAX_DIRECT_QTY;

  const show = (d: Design) => {
    setDesign(d);
    setConfirmed(false);
    setAdded(null);
    update((s) => ({ designs: { ...s.designs, [product.slug]: d } }));
  };
  const commit = (d: Design) => {
    setPast((p) => [...p.slice(-49), design]);
    setFuture([]);
    show(d);
  };
  const setLayers = (list: Layer[]) => commit({ ...design, [side]: list });
  const replace = (layer: Layer) => layers.map((l) => (l.id === layer.id ? layer : l));
  const change = (layer: Layer) => setLayers(replace(keepInside(layer, area)));

  const live = (layer: Layer) => {
    beforeDrag.current ??= design;
    show({ ...design, [side]: replace(layer) });
  };
  const done = () => {
    const before = beforeDrag.current;
    beforeDrag.current = null;
    if (!before) return;
    setPast((p) => [...p.slice(-49), before]);
    setFuture([]);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    setFuture([design, ...future]);
    show(last);
  };
  const redo = () => {
    const [first, ...rest] = future;
    if (!first) return;
    setFuture(rest);
    setPast([...past, design]);
    show(first);
  };

  const insert = (layer: Layer) => {
    setLayers([...layers, layer]);
    setSelectedId(layer.id);
  };
  const remove = (id: string) => {
    setLayers(layers.filter((l) => l.id !== id));
    setSelectedId(null);
  };
  const upload = useUpload((artwork) => {
    const art = artFromUpload(artwork);
    update(() => ({ art }));
    insert(artToLayer(art, area));
  });
  const addText = async () => {
    const text = "Your text";
    insert(artToLayer({ type: "text", text, font: "space", color: "auto", aspect: await textAspect(text, "space") }, area));
  };
  const scale = (layer: Layer, k: number) => change({ ...layer, w: layer.w * k, h: layer.h * k });

  const onKey = (e: React.KeyboardEvent, layer: Layer) => {
    const by = e.shiftKey ? 10 : 2;
    const acts: Record<string, () => void> = {
      ArrowLeft: () => change({ ...layer, x: layer.x - by }),
      ArrowRight: () => change({ ...layer, x: layer.x + by }),
      ArrowUp: () => change({ ...layer, y: layer.y - by }),
      ArrowDown: () => change({ ...layer, y: layer.y + by }),
      "+": () => scale(layer, 1.05),
      "=": () => scale(layer, 1.05),
      "-": () => scale(layer, 1 / 1.05),
      Delete: () => remove(layer.id),
      Backspace: () => remove(layer.id),
    };
    const act = e.metaKey || e.ctrlKey ? undefined : acts[e.key];
    if (act) {
      e.preventDefault();
      act();
    }
  };
  const onShortcut = (e: React.KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
    if ((e.target as HTMLElement).closest("input, textarea")) return;
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  };

  const nameOf = (layer: Layer) =>
    layer.type === "text" ? `“${layer.text.replace(/\n/g, " ")}”` : (artworks[layer.artworkId]?.name ?? "Artwork");

  const goTo = (n: number) => {
    setStep(n);
    if (n >= 3 || n === 0) setSelectedId(null);
    else if (!selected) setSelectedId(layers.at(-1)?.id ?? null);
    panel.current?.scrollTo({ top: 0 });
  };
  const turnTo = (s: Side) => {
    setSide(s);
    setSelectedId(design[s].at(-1)?.id ?? null);
  };

  const warnings = sidesOf(product).flatMap((s) =>
    design[s].flatMap((l) => {
      const file = l.type === "image" ? artworks[l.artworkId] : undefined;
      return file && qualityOf(l, file) === "low" ? [`${file.name} on the ${s} is too small to print well.`] : [];
    }),
  );

  const add = () => {
    update((s) => ({
      cart: addToCart(s.cart, {
        id: newId(), slug: product.slug, colour, options, key, design,
        sizes, confirmedAt: new Date().toISOString(),
      }),
    }));
    setAdded({ pieces, colour: getColour(product, colour).name });
    setSizes({});
    setConfirmed(false);
  };

  const blocked =
    step >= 1 && sides === 0 ? "Add artwork first"
    : step >= 3 && pieces === 0 ? "Choose a size first"
    : step >= 3 && short > 0 ? `Add ${short} more pieces`
    : "";
  const canAdd = !blocked && !overLimit && confirmed;

  return (
    <div onKeyDown={onShortcut} className="md:grid md:h-[calc(100dvh-101px)] md:min-h-[600px] md:grid-cols-[1fr_420px]">
      <h1 className="sr-only">Design your {product.name}</h1>

      <div className="sticky top-[69px] z-20 flex h-[44dvh] min-h-[290px] flex-col bg-soft md:static md:h-auto md:min-h-0">
        <div className="flex items-center gap-1 p-2 md:p-4">
          {sidesOf(product).length > 1 && (
            <div role="group" aria-label="Side" className="flex rounded-control bg-white p-0.5">
              {sidesOf(product).map((s) => (
                <button key={s} type="button" aria-pressed={side === s} onClick={() => turnTo(s)} className="min-h-10 rounded-[6px] px-3.5 font-medium aria-pressed:bg-ink aria-pressed:text-white">
                  {s === "front" ? "Front" : "Back"}
                </button>
              ))}
            </div>
          )}
          <span className="ml-auto" />
          <ToolButton label="Undo" disabled={!past.length} onClick={undo}><Undo2 size={20} aria-hidden /></ToolButton>
          <ToolButton label="Redo" disabled={!future.length} onClick={redo}><Redo2 size={20} aria-hidden /></ToolButton>
          <ToolButton label={zoom ? "Show whole product" : "Zoom to print area"} onClick={() => setZoom(!zoom)}>
            {zoom ? <ZoomOut size={20} aria-hidden /> : <ZoomIn size={20} aria-hidden />}
          </ToolButton>
        </div>
        <div className="min-h-0 flex-1 px-2 pb-2 md:px-8">
          <Stage
            product={product} colour={colour} side={side} layers={layers} selected={selected} zoom={zoom}
            onSelect={setSelectedId} onLive={live} onDone={done} onKey={onKey} nameOf={nameOf}
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-col border-line pb-24 md:border-l md:pb-0">
        <ol className="grid grid-cols-5 border-b border-line">
          {STEPS.map((name, i) => (
            <li key={name}>
              <button type="button" aria-current={step === i ? "step" : undefined} onClick={() => goTo(i)} className="min-h-13 w-full border-b-3 border-transparent text-[0.9375rem] text-quiet hover:text-ink aria-[current=step]:border-orange aria-[current=step]:font-semibold aria-[current=step]:text-ink">
                {name}
              </button>
            </li>
          ))}
        </ol>

        <div ref={panel} className="flex-1 space-y-7 p-5 md:overflow-y-auto md:p-6">
          {step === 0 && (
            <>
              <div>
                <label htmlFor="studio-product" className="font-semibold">Product</label>
                <select id="studio-product" className="field mt-2" value={product.slug} onChange={(e) => router.push(`/studio/${e.target.value}/`)}>
                  {PRODUCTS.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                </select>
              </div>
              <OptionCards
                product={product} name="studio" value={options} qty={Math.max(1, pieces + inCart)} prints={prints}
                onChange={(o) => { setAdded(null); setConfirmed(false); update((s) => ({ options: { ...s.options, [product.slug]: o } })); }}
              />
              <div>
                <p className="font-semibold">Colour: <span className="font-normal">{getColour(product, colour).name}</span></p>
                <div className="mt-1 -ml-1.5">
                  <Swatches product={product} name="studio-colour" value={colour} onChange={(id) => { setAdded(null); update((s) => ({ colours: { ...s.colours, [product.slug]: id } })); }} />
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div>
                <div className="grid grid-cols-2 gap-3">
                  <UploadButton upload={upload}>{layers.length ? "Add file" : "Add your logo"}</UploadButton>
                  <button type="button" className="btn btn-quiet" onClick={addText}><Type size={20} aria-hidden /> Add text</button>
                </div>
                <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{upload.error}</p>
                <p className="mt-2 text-sm text-quiet">PNG, JPG, WebP or SVG, up to 25 MB.</p>
              </div>
              {selected?.type === "text" && <TextTools key={selected.id} layer={selected} hex={getColour(product, colour).hex} onChange={change} />}
              {selected?.type === "image" && <ImageTools layer={selected} onChange={change} />}
              {layers.length > 0 && (
                <div>
                  <h3 className="font-sans text-base tracking-normal">On the {side}</h3>
                  <ul className="mt-2 divide-y divide-line border-y border-line">
                    {[...layers].reverse().map((layer) => {
                      const i = layers.indexOf(layer);
                      const swap = (to: number) => {
                        const list = [...layers];
                        [list[i], list[to]] = [list[to]!, list[i]!];
                        setLayers(list);
                      };
                      return (
                        <li key={layer.id} className="flex items-center">
                          <button type="button" aria-pressed={layer.id === selectedId} onClick={() => setSelectedId(layer.id)} className="min-h-12 min-w-0 flex-1 truncate text-left aria-pressed:font-semibold">{nameOf(layer)}</button>
                          {layers.length > 1 && (
                            <>
                              <ToolButton label={`Move ${nameOf(layer)} forward`} disabled={i === layers.length - 1} onClick={() => swap(i + 1)}><ChevronUp size={20} aria-hidden /></ToolButton>
                              <ToolButton label={`Move ${nameOf(layer)} back`} disabled={i === 0} onClick={() => swap(i - 1)}><ChevronDown size={20} aria-hidden /></ToolButton>
                            </>
                          )}
                          <ToolButton label={`Delete ${nameOf(layer)}`} onClick={() => remove(layer.id)}><Trash2 size={19} aria-hidden /></ToolButton>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}

          {step === 2 && (selected ? (
            <>
              <div>
                <h2 className="text-xl md:text-xl">Position</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {presetsFor(area, side).map((p) => (
                    <button key={p.id} type="button" className="btn btn-quiet px-4" onClick={() => change({ ...selected, ...placeAt(area, selected.w / selected.h, p.id) })}>{p.label}</button>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-1">
                  {([["Left", -2, 0, ArrowLeft], ["Up", 0, -2, ArrowUp], ["Down", 0, 2, ArrowDown], ["Right", 2, 0, ArrowRight]] as const).map(([label, dx, dy, Icon]) => (
                    <ToolButton key={label} label={`Move ${label.toLowerCase()} 2 mm`} onClick={() => change({ ...selected, x: selected.x + dx, y: selected.y + dy })}><Icon size={20} aria-hidden /></ToolButton>
                  ))}
                  <ToolButton label="Centre between the sides" onClick={() => change({ ...selected, x: area.w / 2 })}><AlignCenterVertical size={20} aria-hidden /></ToolButton>
                </div>
              </div>
              <div>
                <label htmlFor="size" className="flex justify-between font-semibold">
                  Printed size <span className="font-normal tabular-nums">{(selected.w / 10).toFixed(1)} × {(selected.h / 10).toFixed(1)} cm</span>
                </label>
                <input
                  id="size" type="range" min={10} max={area.w} step={1} value={Math.round(selected.w)}
                  onChange={(e) => { const k = Number(e.target.value) / selected.w; live(keepInside({ ...selected, w: selected.w * k, h: selected.h * k }, area)); }}
                  onPointerUp={done} onKeyUp={done} onBlur={done}
                />
                <label htmlFor="turn" className="mt-4 flex justify-between font-semibold">
                  Rotation <span className="font-normal tabular-nums">{selected.rotation}°</span>
                </label>
                <input
                  id="turn" type="range" min={-180} max={180} step={1} value={selected.rotation}
                  onChange={(e) => live(keepInside({ ...selected, rotation: Number(e.target.value) }, area))}
                  onPointerUp={done} onKeyUp={done} onBlur={done}
                />
              </div>
              {selected.type === "image" && <QualityNote layer={selected} onFix={change} />}
              {method.id === "embroidery" && <StitchNote layer={selected} />}
              {sidesOf(product).length > 1 && (
                <button
                  type="button" className="btn btn-quiet w-full"
                  onClick={() => {
                    const other: Side = side === "front" ? "back" : "front";
                    const target = product.areas[other]!;
                    const copy = keepInside({ ...selected, id: newId(), x: (selected.x / area.w) * target.w, y: (selected.y / area.h) * target.h }, target);
                    commit({ ...design, [other]: [...design[other], copy] });
                    setSide(other);
                    setSelectedId(copy.id);
                  }}
                >
                  <Copy size={18} aria-hidden /> Copy to the {side === "front" ? "back" : "front"}
                </button>
              )}
            </>
          ) : (
            <p className="text-quiet">
              {layers.length ? "Select something on the product to move or resize it." : `Nothing on the ${side} yet.`}{" "}
              {!layers.length && <button type="button" className="font-semibold text-ink underline underline-offset-4" onClick={() => goTo(1)}>Add artwork</button>}
            </p>
          ))}

          {step === 3 && (
            <>
              <div>
                <h2 className="text-xl md:text-xl">How many of each size?</h2>
                <p className="mt-1 mb-4 text-quiet">{getColour(product, colour).name}. You can add other colours after this one.</p>
                <SizeGrid sizes={product.sizes} value={sizes} onChange={(v) => { setSizes(v); setAdded(null); }} />
              </div>
              {inCart > 0 && <p className="text-quiet">{inCart} of this design already in your cart count towards the price.</p>}
              {pieces > 0 && short > 0 && <p role="alert" className="rounded-control border-l-4 border-orange bg-soft p-3">{method.name} starts at {method.min} pieces of one design. Add {short} more, or choose another method.</p>}
              {pieces > 0 && (
                <dl className="space-y-1.5 border-y border-line py-3.5 tabular-nums">
                  <div className="flex justify-between"><dt>{quality.gsm ? `${quality.gsm} gsm ` : `${quality.name} `}{product.name.replace(/^./, (c) => c.toLowerCase())}</dt><dd>{formatPrice(garment)}</dd></div>
                  <div className="flex justify-between"><dt>{method.name}, {prints.map((x) => `${x} print`).join(" and ")}</dt><dd>{formatPrice(print)}</dd></div>
                  <div className="flex justify-between font-semibold"><dt>Price per piece</dt><dd>{formatPrice(unit)}</dd></div>
                </dl>
              )}
              {next && pieces > 0 && short <= 0 && <p className="rounded-control bg-soft p-3.5">Add {next.add} more to save {formatPrice(next.saving)} on each piece.</p>}
              {overLimit && <LimitNote />}
            </>
          )}

          {step === 4 && (added ? (
            <div role="status">
              <h2 className="text-2xl md:text-2xl">Added to your cart</h2>
              <p className="mt-2 text-quiet">{added.pieces} {added.pieces === 1 ? "piece" : "pieces"} in {added.colour.toLowerCase()}.</p>
              <Link href="/cart/" className="btn btn-primary mt-5 w-full">View cart</Link>
              <button type="button" className="btn btn-quiet mt-3 w-full" onClick={() => goTo(0)}>Add another colour</button>
            </div>
          ) : (
            <>
              <h2 className="text-xl md:text-xl">Check your design</h2>
              <div className="!mt-4 grid grid-cols-2 gap-3">
                {sidesOf(product).map((s) => (
                  <div key={s}>
                    <div className="rounded-panel bg-soft p-2">
                      <ProductPreview product={product} colour={colour} side={s} layers={design[s]} className="aspect-square w-full" label={`${s} preview`} />
                    </div>
                    <p className="mt-1 text-sm text-quiet">{s === "front" ? "Front" : "Back"}{design[s].length ? "" : ", not printed"}</p>
                  </div>
                ))}
              </div>
              <dl className="divide-y divide-line border-y border-line">
                {sidesOf(product).flatMap((s) => design[s].map((l) => (
                  <div key={l.id} className="flex justify-between gap-4 py-2.5">
                    <dt className="min-w-0 truncate">{nameOf(l)}</dt>
                    <dd className="shrink-0 tabular-nums">{(l.w / 10).toFixed(1)} × {(l.h / 10).toFixed(1)} cm, {s}</dd>
                  </div>
                )))}
                <div className="flex justify-between gap-4 py-2.5">
                  <dt>{Object.entries(sizes).filter(([, n]) => n).map(([s, n]) => `${n} × ${s}`).join(", ") || "No sizes chosen"}</dt>
                  <dd className="shrink-0">{getColour(product, colour).name}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5"><dt>Quality and print</dt><dd className="text-right">{describeOptions(product, options)}</dd></div>
              </dl>
              {warnings.map((w) => <p key={w} className="rounded-control border-l-4 border-orange bg-soft p-3">{w}</p>)}
              {overLimit && <LimitNote />}
              {!blocked ? (
                <label className="flex gap-3">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5" />
                  <span>I have checked the spelling, size and position. I understand printed colours can differ slightly from my screen.</span>
                </label>
              ) : (
                <p className="text-quiet">{sides === 0 ? "Add artwork, then choose sizes, to finish." : pieces === 0 ? "Choose at least one size to finish." : `${method.name} starts at ${method.min} pieces. Go back to sizes and add ${short} more.`}</p>
              )}
            </>
          ))}
        </div>

        {!(step === 4 && added) && (
          <div className="flex items-center gap-4 border-t border-line bg-white px-5 py-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 md:px-6 md:py-4">
            <p className="leading-tight" aria-live="polite">
              <span className="block font-display text-xl font-semibold tabular-nums">{formatPrice(unit * Math.max(1, pieces))}</span>
              <span className="text-sm text-quiet">{pieces ? `${pieces} at ${formatPrice(unit)}` : "for one piece"}</span>
            </p>
            {step < 4 ? (
              <button type="button" className="btn btn-primary flex-1" disabled={!!blocked} onClick={() => goTo(step + 1)}>
                {blocked || ["Add artwork", "Place it", "Choose sizes", "Review"][step]}
              </button>
            ) : (
              <button type="button" className="btn btn-primary flex-1" disabled={!canAdd} onClick={add}>Add to cart</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ToolButton({ label, children, ...rest }: { label: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-black/8 disabled:text-ink/30 disabled:hover:bg-transparent" {...rest}>
      {children}
    </button>
  );
}

const LimitNote = () => (
  <p role="alert" className="rounded-control border-l-4 border-orange bg-soft p-3">
    Orders above {MAX_DIRECT_QTY} pieces of one design need a quote. Reduce it to {MAX_DIRECT_QTY} or fewer to add it to your cart.
  </p>
);

function TextTools({ layer, hex, onChange }: { layer: TextLayer; hex: string; onChange: (l: Layer) => void }) {
  const [text, setText] = useState(layer.text);
  const newest = useRef(0);

  /** Keeps the letters the same height when the words or font change. */
  const refit = async (patch: Partial<TextLayer>) => {
    const turn = ++newest.current;
    const merged = { ...layer, ...patch };
    const aspect = await textAspect(merged.text, merged.font);
    if (turn !== newest.current) return;
    const h = (layer.h / layer.text.split("\n").length) * merged.text.split("\n").length;
    onChange({ ...merged, h, w: h * aspect });
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="words" className="font-semibold">Your words</label>
        <textarea
          id="words" rows={2} maxLength={80} value={text}
          className="field mt-2 py-3"
          onFocus={(e) => { if (text === "Your text") e.target.select(); }}
          onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) void refit({ text: e.target.value }); }}
        />
      </div>
      <fieldset>
        <legend className="font-semibold">Font</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {DESIGN_FONTS.map((f) => (
            <label key={f.id} className="flex min-h-12 items-center justify-center rounded-control border border-ink/25 px-2 text-center text-lg leading-none hover:border-ink has-checked:border-2 has-checked:border-ink has-focus-visible:outline-3 has-focus-visible:outline-blue" style={{ fontFamily: getFont(f.id).family, fontWeight: f.weight }}>
              <input type="radio" name="font" className="sr-only" checked={layer.font === f.id} onChange={() => void refit({ font: f.id })} />
              {f.name}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-semibold">Text colour</legend>
        <div className="mt-1 -ml-1.5 flex flex-wrap gap-1">
          {INKS.map(([ink, name]) => {
            const on = layer.color === ink || (layer.color === "auto" && ink === inkFor(hex));
            return (
              <label key={ink} title={name} className="grid size-11 place-items-center rounded-full has-checked:ring-2 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-3 has-focus-visible:outline-blue">
                <input type="radio" name="ink" className="sr-only" aria-label={name} checked={on} onChange={() => onChange({ ...layer, color: ink })} />
                <span className="size-7.5 rounded-full border border-black/25" style={{ background: ink }} />
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

function ImageTools({ layer, onChange }: { layer: ImageLayer; onChange: (l: Layer) => void }) {
  const artwork = useStore((s) => s.artworks[layer.artworkId]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  if (!artwork) return null;

  const toggle = async (on: boolean) => {
    setNote("");
    if (on && !artwork.srcNoBg) {
      setBusy(true);
      const srcNoBg = await removeBackground(artwork.src).catch(() => null);
      setBusy(false);
      if (srcNoBg === artwork.src) return setNote("This file already has a clear background.");
      if (!srcNoBg) return setNote("The background could not be removed from this file.");
      update((s) => ({ artworks: { ...s.artworks, [artwork.id]: { ...artwork, srcNoBg } } }));
    }
    onChange({ ...layer, removeBg: on });
  };

  return (
    <div className="space-y-4">
      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input type="checkbox" checked={layer.removeBg} disabled={busy} onChange={(e) => void toggle(e.target.checked)} />
        {busy ? "Removing background…" : "Remove plain background"}
      </label>
      <p role="status" className="text-sm text-quiet empty:hidden">{note}</p>
      <QualityNote layer={layer} onFix={onChange} />
    </div>
  );
}

function QualityNote({ layer, onFix }: { layer: ImageLayer; onFix: (l: Layer) => void }) {
  const artwork = useStore((s) => s.artworks[layer.artworkId]);
  if (!artwork) return null;
  const quality = qualityOf(layer, artwork);
  const dpi = printDpi(layer, artwork);
  if (quality === "vector") return <Note title="Great print quality">This file stays sharp at any size.</Note>;
  if (quality === "great") return <Note title="Great print quality">{dpi} dots per inch at this size.</Note>;
  const target = quality === "soft" ? 200 : 120;
  const width = maxWidthAt(artwork, target);
  return (
    <Note warn title={quality === "soft" ? "May look slightly soft" : "Too small to print well"}>
      {dpi} dots per inch at this size. {quality === "soft" ? "It stays sharp" : "It prints acceptably"} up to {(width / 10).toFixed(1)} cm wide.
      {width >= 10 && (
        <button type="button" className="mt-1 block min-h-11 font-semibold underline underline-offset-4" onClick={() => onFix({ ...layer, w: width, h: (width * layer.h) / layer.w })}>
          Resize to {(width / 10).toFixed(1)} cm
        </button>
      )}
      {quality === "low" && <span className="block">A larger version of the file will also fix this.</span>}
    </Note>
  );
}

/** Letters shorter than this are hard to stitch cleanly. Confirm with the embroiderer. */
const MIN_STITCH_MM = 8;

function StitchNote({ layer }: { layer: Layer }) {
  if (layer.type === "image")
    return <Note title="Check this suits embroidery">Thread works for solid shapes and a few colours. For photos, gradients or fine lines, choose DTF print.</Note>;
  const letters = (layer.h / layer.text.split("\n").length) * 0.65;
  if (letters >= MIN_STITCH_MM) return null;
  return <Note warn title="Letters are small for stitching">They are about {letters.toFixed(0)} mm tall. Make them at least {MIN_STITCH_MM} mm, or choose DTF print.</Note>;
}

const Note = ({ title, warn, children }: { title: string; warn?: boolean; children: React.ReactNode }) => (
  <div className={`rounded-control border-l-4 bg-soft p-3.5 ${warn ? "border-orange" : "border-ink"}`}>
    <p className="font-semibold">{title}</p>
    <div className="text-sm">{children}</div>
  </div>
);
