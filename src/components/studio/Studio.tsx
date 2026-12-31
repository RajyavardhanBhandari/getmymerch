"use client";

import {
  AlignCenterHorizontal, AlignCenterVertical, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Copy,
  LoaderCircle, Redo2, RefreshCw, Scissors, Shapes, Sparkle, Trash2, TriangleAlert, Type, Undo2, ZoomIn, ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PRODUCTS, getColour, getProduct, inSentence, sidesOf, type PrintZone, type Product, type Rect, type Side } from "@/lib/catalog";
import { addToCart, groupQty, type PieceName } from "@/lib/cart";
import {
  EMPTY_DESIGN, arcOf, artToLayer, boundsOf, clearPart, designKey, fitLayers, inTheWay, inkFor, keepInside, maxWidthAt, moveLayers, newId, placeAt, presetsFor,
  printDpi, printSizes, qualityOf, surfaceOf, swapCut, tooBigFor, type Design, type ImageLayer, type Layer, type ShapeLayer, type TextLayer,
} from "@/lib/design";
import { DESIGN_FONTS, getFont } from "@/lib/fonts";
import { cutOut } from "@/lib/cutout";
import { removeBackground } from "@/lib/images";
import { MAX_DIRECT_QTY, countPieces, formatPrice, nextBreak, priceBands, resolveOptions, unitPrice, type Options, type Sizes } from "@/lib/pricing";
import { replaced } from "@/lib/replaced";
import type { PrintMethod } from "@/lib/price-list";
import { getShape } from "@/lib/shapes";
import { addArtwork, getOriginal, getState, update, useStore } from "@/lib/store";
import { buildTemplate, type Template } from "@/lib/templates";
import { layersWithName, textAspect, textBox } from "@/lib/text";
import { UploadError } from "@/lib/upload-error";
import { SaveDesign } from "../account/SaveDesign";
import { BuyMore, PriceLadder, biggestSize } from "../BuyMore";
import { SizeChart } from "../SizeChart";
import { UploadButton, artFromUpload, useUpload } from "../ArtworkField";
import { OptionCards, describeOptions } from "../OptionCards";
import { ProductPreview } from "../ProductPreview";
import { SizeGrid } from "../SizeGrid";
import { Swatches } from "../Swatches";
import { DesignPanel, ShapePanel } from "./AddPanels";
import { Mockup } from "./Mockup";
import { Names } from "./Names";
import { ProductPicker } from "./ProductPicker";
import { Stage } from "./Stage";

const STEPS = ["Product", "Artwork", "Place", "Quantity", "Review"] as const;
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
  if (saved)
    return Object.fromEntries((["front", "back"] as const).map((s) => [s, product.areas[s] ? saved[s].map((l) => keepInside(l, product.areas[s]!)) : []])) as Design;
  return art ? { ...EMPTY_DESIGN, front: [artToLayer(art, product.areas.front!)] } : EMPTY_DESIGN;
}

function Editor({ product }: { product: Product }) {
  const router = useRouter();
  const [design, setDesign] = useState(() => startingDesign(product));
  const [past, setPast] = useState<Design[]>(() => (replaced.has(product.slug) ? [replaced.get(product.slug)!] : []));
  const [future, setFuture] = useState<Design[]>([]);
  const [side, setSide] = useState<Side>(() => (design.back.length && !design.front.length ? "back" : "front"));
  const [selectedId, setSelectedId] = useState<string | null>(() => design[side][0]?.id ?? null);
  const [step, setStep] = useState(0);
  const [zoom, setZoom] = useState<Rect | null>(null);
  const [plainSizes, setSizes] = useState<Sizes>(() => (product.sizes.length === 1 ? { [product.sizes[0]!]: 1 } : {}));
  const [panelOpen, setPanelOpen] = useState<"designs" | "shapes" | null>(() => (design[side].length ? null : "designs"));
  const [names, setNames] = useState<PieceName[] | null>(null);
  const [nameId, setNameId] = useState("");
  const [piece, setPiece] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [added, setAdded] = useState<{ pieces: number; colour: string } | null>(null);
  const beforeDrag = useRef<Design | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const colour = useStore((s) => s.colours[product.slug]) ?? product.colours[0]!.id;
  const artworks = useStore((s) => s.artworks);
  const picked = useStore((s) => s.options[product.slug]);
  const cart = useStore((s) => s.cart);

  const area = product.areas[side]!;
  const surface = surfaceOf(area);
  const layers = design[side];
  const selected = layers.find((l) => l.id === selectedId);
  const prints = printSizes(design);
  const sides = prints.length;
  const textLayers = sidesOf(product).flatMap((s) => design[s].filter((l): l is TextLayer => l.type === "text"));
  const nameLayer = names ? (textLayers.find((l) => l.id === nameId) ?? textLayers[0]) : undefined;
  const sizes: Sizes = nameLayer && names
    ? names.reduce<Sizes>((all, n) => (n.name.trim() ? { ...all, [n.size]: (all[n.size] ?? 0) + 1 } : all), {})
    : plainSizes;
  const pieces = countPieces(sizes);
  const named = (s: Side) => (step >= 3 ? layersWithName(design[s], nameLayer?.id, names?.[piece]?.name, product.areas[s]!) : design[s]);
  const { quality, method } = resolveOptions(product, picked);
  const options: Options = { quality: quality.id, method: method.id };
  const key = designKey(product, design, options);
  const inCart = groupQty(cart, key);
  const { garment, print, unit } = unitPrice(product, options, pieces + inCart, prints);
  const next = nextBreak(product, options, pieces + inCart, prints);
  const short = method.min - pieces - inCart;
  const tooBig = tooBigFor(method, design);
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
    // Its own tools come first now.
    setPanelOpen(null);
  });
  const addText = async () => {
    const text = "Your text";
    insert(artToLayer({ type: "text", text, font: "space", color: "auto", aspect: await textAspect(text, "space") }, area));
  };
  const addShape = (id: string) => {
    const shape = getShape(id);
    const place = placeAt(area, shape.aspect, "centre");
    const k = shape.aspect > 4 ? 1 : 0.5;
    insert({ id: newId(), ...place, w: place.w * k, h: place.h * k, type: "shape", shape: id, color: "auto" });
  };
  const addTemplate = async (t: Template) => {
    const made = await buildTemplate(t, area);
    setLayers(made);
    setSelectedId(made.find((l) => l.type === "text")?.id ?? null);
    setPanelOpen(null);
  };
  /** Opens another product with this design already on it. Undo there brings back what it had before. */
  const carryTo = (slug: string) => {
    const other = getProduct(slug)!;
    const from = design.front.length ? design.front : design.back;
    if (from.length) {
      const moved: Design = design.back.length && other.areas.back
        ? { front: moveLayers(design.front, product.areas.front!, other.areas.front!), back: moveLayers(design.back, product.areas.back!, other.areas.back) }
        : { front: moveLayers(from, product.areas[design.front.length ? "front" : "back"]!, other.areas.front!), back: [] };
      const before = getState().designs[slug];
      if (before && before.front.length + before.back.length) replaced.set(slug, before);
      else replaced.delete(slug);
      update((s) => ({ designs: { ...s.designs, [slug]: moved } }));
    }
    router.push(`/studio/${slug}/`);
  };
  const scale = (layer: Layer, k: number) => change({ ...layer, w: layer.w * k, h: layer.h * k });

  const onKey = (e: React.KeyboardEvent, layer: Layer) => {
    const by = (e.shiftKey ? 10 : 2) * Math.min(1, area.w / 100);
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

  const pickColour = (id: string) => {
    setAdded(null);
    update((s) => ({ colours: { ...s.colours, [product.slug]: id } }));
  };

  const nameOf = (layer: Layer) =>
    layer.type === "text" ? `“${layer.text.replace(/\n/g, " ")}”` : layer.type === "shape" ? getShape(layer.shape).name : (artworks[layer.artworkId]?.name ?? "Artwork");

  const goTo = (n: number) => {
    setStep(n);
    if (n >= 3 || n === 0) setSelectedId(null);
    else if (!selected) setSelectedId(layers.at(-1)?.id ?? null);
    panel.current?.scrollTo({ top: 0 });
  };
  /** The part to zoom in on: around the selected piece, so a small chest logo is easy to handle, or the whole surface. */
  const closeUp = (): Rect => {
    const box = selected && boundsOf(selected);
    const size = box && Math.max(box.w, box.h, 80) * 2;
    if (!size || size >= surface.w) return surface;
    const from = (at: number, start: number, length: number) => Math.max(start, Math.min(start + length - size, at - size / 2));
    return { x: from(selected.x, surface.x, surface.w), y: from(selected.y, surface.y, surface.h), w: size, h: size };
  };
  const turnTo = (s: Side) => {
    setZoom(null);
    setSide(s);
    setSelectedId(design[s].at(-1)?.id ?? null);
  };

  const addTo = biggestSize(sizes, product.sizes);
  const more = next && pieces > 0 && short <= 0 && (
    <BuyMore next={next} size={product.sizes.length > 1 ? addTo : undefined} onAdd={names ? undefined : () => { setSizes({ ...sizes, [addTo]: (sizes[addTo] ?? 0) + next.add }); setConfirmed(false); setAdded(null); }} />
  );
  const other: Side = side === "front" ? "back" : "front";
  /** An empty side can start as a copy of the other one. */
  const copyOver = !layers.length && design[other].length > 0 && (
    <button
      type="button" className="btn btn-quiet w-full"
      onClick={() => {
        const copies = moveLayers(design[other], product.areas[other]!, area);
        setLayers(copies);
        setSelectedId(copies.at(-1)!.id);
      }}
    >
      <Copy size={18} aria-hidden /> Use the {other} design here too
    </button>
  );

  /** Pictures that would print badly, with the widest size that is still acceptable. */
  const blurry = (s: Side) =>
    design[s].flatMap((l) => {
      const file = l.type === "image" ? artworks[l.artworkId] : undefined;
      return file && l.type === "image" && qualityOf(l, file) === "low" ? [{ layer: l, name: file.name, side: s, best: maxWidthAt(file, 120) }] : [];
    });
  const warnings = sidesOf(product).flatMap(blurry);
  /** Pieces that run into buttons, a zip or a seam. */
  const crossing = sidesOf(product).flatMap((s) => design[s].flatMap((l) => inTheWay(l, product.areas[s]!).map((z) => ({ layer: l, side: s, zone: z }))));
  const makeSmaller = ({ layer, side: s, best }: (typeof warnings)[number]) =>
    commit({ ...design, [s]: design[s].map((l) => (l.id === layer.id ? keepInside({ ...l, w: best, h: (best * l.h) / l.w }, product.areas[s]!) : l)) });
  const onStage = blurry(side).find((w) => w.layer.id === selectedId) ?? blurry(side)[0];

  const add = () => {
    update((s) => ({
      cart: addToCart(s.cart, {
        id: newId(), slug: product.slug, colour, options, key, design,
        sizes, ...(nameLayer && names && { names: { layerId: nameLayer.id, rows: names.filter((n) => n.name.trim()) } }), confirmedAt: new Date().toISOString(),
      }),
    }));
    setAdded({ pieces, colour: getColour(product, colour).name });
    setSizes({});
    setNames(null);
    setConfirmed(false);
  };

  const blocked =
    step >= 1 && sides === 0 ? "Add artwork first"
    : step >= 3 && tooBig ? `Too big for ${inSentence(method.name)}`
    : step >= 3 && pieces === 0 ? (names ? "Add a name first" : product.sizes.length > 1 ? "Choose a size first" : "Choose a quantity first")
    : step >= 3 && short > 0 ? `Add ${short} more pieces`
    : "";
  const canAdd = !blocked && !overLimit && confirmed;

  return (
    <div onKeyDown={onShortcut} className="md:grid md:h-[calc(100dvh-101px)] md:min-h-[600px] md:grid-cols-[1fr_420px]">
      <h1 className="sr-only">Design your {product.name}</h1>

      <div className="sticky top-[57px] z-20 flex h-[44dvh] min-h-[290px] flex-col bg-soft md:static md:h-auto md:min-h-0">
        <div className="flex items-center gap-1 p-2 md:p-4">
          {sidesOf(product).length > 1 && (
            <div role="group" aria-label="Side" className="flex rounded-control bg-white p-0.5">
              {sidesOf(product).map((s) => (
                <button key={s} type="button" aria-pressed={side === s} onClick={() => turnTo(s)} className="relative min-h-10 rounded-[6px] px-3.5 font-medium aria-pressed:bg-ink aria-pressed:text-white">
                  {s === "front" ? "Front" : "Back"}{design[s].length > 0 && <><span className="absolute right-1 top-1 size-1.5 rounded-full bg-orange" aria-hidden /><span className="sr-only">, has a design</span></>}
                </button>
              ))}
            </div>
          )}
          <span className="ml-auto" />
          <SaveDesign {...{ product, colour, options, design }} />
          <ToolButton label="Undo" disabled={!past.length} onClick={undo}><Undo2 size={20} aria-hidden /></ToolButton>
          <ToolButton label="Redo" disabled={!future.length} onClick={redo}><Redo2 size={20} aria-hidden /></ToolButton>
          <ToolButton label={zoom ? "Show whole product" : "Zoom in on the print"} onClick={() => setZoom(zoom ? null : closeUp())}>
            {zoom ? <ZoomOut size={20} aria-hidden /> : <ZoomIn size={20} aria-hidden />}
          </ToolButton>
        </div>
        <div className="relative min-h-0 flex-1 px-2 pb-2 md:px-8">
          {onStage && step > 0 && (
            <div role="status" className="absolute inset-x-2 bottom-2 z-10 mx-auto flex w-fit max-w-full items-center gap-2 rounded-control bg-ink py-1 pr-1 pl-3 text-sm text-white shadow-lg">
              <TriangleAlert size={18} className="shrink-0 text-orange" aria-hidden />
              <span>Too blurry to print at this size</span>
              {onStage.best >= 10 && <button type="button" onClick={() => makeSmaller(onStage)} className="min-h-10 shrink-0 rounded-[6px] bg-white px-3 font-semibold text-ink">Fix size</button>}
            </div>
          )}
          <Stage
            product={product} colour={colour} side={side} layers={named(side)} selected={selected} zoom={zoom}
            onSelect={setSelectedId} onLive={live} onDone={done} onKey={onKey} nameOf={nameOf}
          />
        </div>
        <div className="flex items-center justify-center gap-3 px-4 pb-3 max-md:hidden">
          <Swatches product={product} name="stage-colour" value={colour} onChange={pickColour} />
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
                <ProductPicker product={product} layers={design.front} onPick={carryTo} />
                {sides > 0 && <p className="mt-1 text-sm text-quiet">Your design moves with you to another product.</p>}
              </div>
              <OptionCards
                product={product} name="studio" value={options} qty={Math.max(1, pieces + inCart)} prints={prints}
                onChange={(o) => { setAdded(null); setConfirmed(false); update((s) => ({ options: { ...s.options, [product.slug]: o } })); }}
              />
              <div>
                <p className="font-semibold">Colour: <span className="font-normal">{getColour(product, colour).name}</span></p>
                <div className="mt-1 -ml-1.5">
                  <Swatches product={product} name="studio-colour" value={colour} onChange={pickColour} />
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div>
                <div className="grid grid-cols-2 gap-3">
                  <UploadButton upload={upload}>{layers.length ? "Add file" : "Add logo"}</UploadButton>
                  <button type="button" className="btn btn-quiet" onClick={addText}><Type size={20} aria-hidden /> Add text</button>
                  {([["designs", "Designs", Sparkle], ["shapes", "Icons", Shapes]] as const).map(([id, label, Icon]) => (
                    <button key={id} type="button" aria-expanded={panelOpen === id} className="btn btn-quiet aria-expanded:border-ink aria-expanded:bg-ink aria-expanded:text-white" onClick={() => setPanelOpen(panelOpen === id ? null : id)}><Icon size={20} aria-hidden /> {label}</button>
                  ))}
                </div>
                <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{upload.error}</p>
                <p className="mt-2 text-sm text-quiet">PDF, SVG, PNG, JPG or WebP, up to 25 MB.</p>
              </div>
              {panelOpen === "designs" && (
                <div>
                  <p className="mb-3 text-quiet">{layers.length ? `Picking one replaces what is on the ${side}. Undo brings it back.` : "Pick one, then change the words, fonts and colours."}</p>
                  <DesignPanel area={area} hex={getColour(product, colour).hex} onPick={(t) => void addTemplate(t)} />
                </div>
              )}
              {panelOpen === "shapes" && <ShapePanel onPick={addShape} />}
              {selected?.type === "shape" && <ShapeTools layer={selected} hex={getColour(product, colour).hex} onChange={change} />}
              {selected?.type === "text" && <TextTools key={selected.id} layer={selected} hex={getColour(product, colour).hex} onChange={change} />}
              {selected?.type === "image" && <ImageTools layer={selected} onChange={change} />}
              {copyOver}
              {sidesOf(product).length > 1 && layers.length > 0 && !design[side === "front" ? "back" : "front"].length && (
                <button type="button" className="btn btn-quiet w-full" onClick={() => turnTo(side === "front" ? "back" : "front")}>
                  <RefreshCw size={19} aria-hidden /> Print on the {side === "front" ? "back" : "front"} too, from {formatPrice(unitPrice(product, options, Math.max(1, pieces + inCart), ["small"]).print)}
                </button>
              )}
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
                  <ToolButton label="Centre between top and bottom" onClick={() => change({ ...selected, y: surface.y + surface.h / 2 })}><AlignCenterHorizontal size={20} aria-hidden /></ToolButton>
                  <ToolButton label="Centre between the sides" onClick={() => change({ ...selected, x: surface.x + surface.w / 2 })}><AlignCenterVertical size={20} aria-hidden /></ToolButton>
                  <ToolButton label="Duplicate" onClick={() => insert(keepInside({ ...selected, id: newId(), x: selected.x + area.w * 0.05, y: selected.y + area.h * 0.05 }, area))}><Copy size={19} aria-hidden /></ToolButton>
                </div>
              </div>
              <div>
                <label htmlFor="size" className="flex justify-between font-semibold">
                  Printed size <span className="font-normal tabular-nums">{(selected.w / 10).toFixed(1)} × {(selected.h / 10).toFixed(1)} cm</span>
                </label>
                <input
                  id="size" type="range" min={Math.min(10, area.w / 8)} max={surface.w} step={area.w < 100 ? 0.5 : 1} value={selected.w}
                  onChange={(e) => { const k = Number(e.target.value) / selected.w; live(keepInside({ ...selected, w: selected.w * k, h: selected.h * k }, area)); }}
                  onPointerUp={done} onKeyUp={done} onBlur={done}
                />
                {printSizes({ front: layers, back: [] })[0] === "full" && (
                  <p className="mt-1 text-sm text-quiet">
                    Bigger than about 30 × 50 cm is a full-size print, {formatPrice(unitPrice(product, options, Math.max(1, pieces + inCart), ["full"]).print - unitPrice(product, options, Math.max(1, pieces + inCart), ["large"]).print)} more on each piece.
                  </p>
                )}
                <label htmlFor="turn" className="mt-4 flex justify-between font-semibold">
                  Rotation <span className="font-normal tabular-nums">{selected.rotation}°</span>
                </label>
                <input
                  id="turn" type="range" min={-180} max={180} step={1} value={selected.rotation}
                  onChange={(e) => live(keepInside({ ...selected, rotation: Number(e.target.value) }, area))}
                  onPointerUp={done} onKeyUp={done} onBlur={done}
                />
              </div>
              {crossing.filter((c) => c.layer.id === selected.id).map((c) => (
                <CrossingNote key={c.zone.name + c.zone.x} {...c} onFix={c.zone.seam ? undefined : () => { const clear = clearPart(area); change(keepInside({ ...selected, ...sitIn(selected, clear) }, area)); }} />
              ))}
              {tooBig && <TooBigNote method={method} />}
              {selected.type === "image" && <QualityNote layer={selected} onFix={change} />}
              {method.id === "embroidery" && <StitchNote layer={selected} />}
              {sidesOf(product).length > 1 && (
                <button
                  type="button" className="btn btn-quiet w-full"
                  onClick={() => {
                    const target = surfaceOf(product.areas[other]!);
                    const copy = keepInside({ ...selected, id: newId(), x: target.x + ((selected.x - surface.x) / surface.w) * target.w, y: target.y + ((selected.y - surface.y) / surface.h) * target.h }, product.areas[other]!);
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
              {copyOver && <span className="mt-4 block text-ink">{copyOver}</span>}
            </p>
          ))}

          {step === 3 && (
            <>
              <div>
                <h2 className="text-xl md:text-xl">{product.sizes.length > 1 ? "How many of each size?" : "How many do you need?"}</h2>
                <p className="mt-1 mb-4 text-quiet">{getColour(product, colour).name}. You can add other colours after this one.</p>
                {textLayers.length > 0 && (
                  <label className="mb-4 flex min-h-11 items-center gap-3 font-medium">
                    <input type="checkbox" checked={!!names} onChange={(e) => { setPiece(0); setConfirmed(false); setNames(e.target.checked ? [{ name: "", size: product.sizes.includes("M") ? "M" : product.sizes[0]! }] : null); }} />
                    Put a different name on each piece
                  </label>
                )}
                {nameLayer && names ? (
                  <>
                    {textLayers.length > 1 && (
                      <div className="mb-3">
                        <label htmlFor="name-layer" className="text-sm text-quiet">Text to replace</label>
                        <select id="name-layer" className="field mt-1" value={nameLayer.id} onChange={(e) => setNameId(e.target.value)}>
                          {textLayers.map((l) => <option key={l.id} value={l.id}>{l.text.replace(/\n/g, " ")}</option>)}
                        </select>
                      </div>
                    )}
                    <Names rows={names} sizes={product.sizes} onFocus={setPiece} onChange={(rows) => { setNames(rows); setConfirmed(false); setAdded(null); setPiece((n) => Math.min(n, rows.length - 1)); }} />
                  </>
                ) : (
                  <><SizeChart product={product} className="-mt-3 mb-2" /><SizeGrid sizes={product.sizes} value={sizes} onChange={(v) => { setSizes(v); setAdded(null); }} /></>
                )}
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
              {more}
              <div>
                <h3 className="mb-2 text-base">Buy more, pay less per piece</h3>
                <PriceLadder bands={priceBands(product, options, prints)} qty={pieces + inCart} />
              </div>
              {overLimit && <LimitNote />}
            </>
          )}

          {step === 4 && (added ? (
            <div role="status">
              <h2 className="text-2xl md:text-2xl">Added to your cart</h2>
              <p className="mt-2 text-quiet">{added.pieces} {added.pieces === 1 ? "piece" : "pieces"} in {added.colour.toLowerCase()}.</p>
              <Link href="/cart/" className="btn btn-primary mt-5 w-full">View cart</Link>
              <button type="button" className="btn btn-quiet mt-3 w-full" onClick={() => goTo(0)}>Add another colour</button>
              <h3 className="mt-8 text-lg">Put this design on something else</h3>
              <ul className="mt-3 grid grid-cols-3 gap-2">
                {PRODUCTS.filter((p) => p.slug !== product.slug && p.category !== product.category).slice(0, 9).map((p) => (
                  <li key={p.slug}>
                    <button type="button" onClick={() => carryTo(p.slug)} className="w-full rounded-control border border-ink/20 p-1 text-left hover:border-ink">
                      <ProductPreview small product={p} colour={p.colours[0]!.id} layers={fitLayers(design.front.length ? design.front : design.back, p.areas.front!, false)} className="aspect-square w-full rounded-[5px] bg-soft" />
                      <span className="block truncate px-1 pt-1 text-sm">{p.name}</span>
                      <span className="block px-1 pb-1 text-sm text-quiet">{formatPrice(unitPrice(p, undefined, 1).unit)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <h2 className="text-xl md:text-xl">Check your design</h2>
              <div className="!mt-4 grid grid-cols-2 gap-3">
                {sidesOf(product).map((s) => (
                  <div key={s}>
                    <div className="rounded-panel bg-soft p-2">
                      <ProductPreview product={product} small colour={colour} side={s} layers={named(s)} className="aspect-square w-full" label={`${s} preview`} />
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
              {more}
              <Mockup product={product} design={{ front: product.areas.front ? named("front") : [], back: product.areas.back ? named("back") : [] }} colour={colour} />
              {crossing.map((c) => <CrossingNote key={c.layer.id + c.zone.name + c.zone.x} {...c} />)}
              {tooBig && <TooBigNote method={method} />}
              {warnings.map((w) => (
                <Note key={w.layer.id} warn title={`${w.name} will look blurry`}>
                  It is too small for its size on the {w.side}. {w.best >= 10 ? `Up to ${(w.best / 10).toFixed(1)} cm wide prints acceptably.` : "Add a larger version of the file."}
                  {w.best >= 10 && <button type="button" className="block min-h-11 font-semibold underline underline-offset-4" onClick={() => makeSmaller(w)}>Resize to {(w.best / 10).toFixed(1)} cm</button>}
                </Note>
              ))}
              {overLimit && <LimitNote />}
              {!blocked ? (
                <label className="flex gap-3">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5" />
                  <span>I have checked the spelling, size and position. I understand printed colours can differ slightly from my screen.</span>
                </label>
              ) : (
                <p className="text-quiet">{sides === 0 ? "Add artwork, then choose a quantity, to finish." : pieces === 0 ? "Choose how many you need to finish." : `${method.name} starts at ${method.min} pieces. Go back to sizes and add ${short} more.`}</p>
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
                {blocked || ["Add artwork", "Place it", product.sizes.length > 1 ? "Choose sizes" : "Choose quantity", "Review"][step]}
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
    if (merged.curve) merged.text = merged.text.replace(/\s*\n\s*/g, " ");
    const { aspect, run } = await textBox(merged.text, merged.font, merged.curve);
    if (turn !== newest.current) return;
    const size = layer.curve && layer.run ? layer.h / arcOf(layer.run, layer.curve).h : layer.h / (layer.text.split("\n").length * getFont(layer.font).line);
    const h = size * (merged.curve && run ? arcOf(run, merged.curve).h : merged.text.split("\n").length * getFont(merged.font).line);
    onChange({ ...merged, run, h, w: h * aspect });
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
      <ColourPicker label="Text colour" name="ink" value={layer.color === "auto" ? inkFor(hex) : layer.color} onChange={(color) => onChange({ ...layer, color })} />
      <div>
        <label htmlFor="bend" className="flex justify-between font-semibold">
          Curve <span className="font-normal tabular-nums">{layer.curve ? `${Math.abs(layer.curve)}° ${layer.curve > 0 ? "up" : "down"}` : "Straight"}</span>
        </label>
        <input id="bend" type="range" min={-240} max={240} step={10} value={layer.curve ?? 0} onChange={(e) => { const n = Number(e.target.value); void refit({ curve: Math.abs(n) < 20 ? 0 : n }); }} />
      </div>
      <div>
        <label className="flex min-h-11 items-center gap-3 font-medium">
          <input type="checkbox" checked={!!layer.outline} onChange={(e) => onChange({ ...layer, outline: e.target.checked ? inkFor(layer.color === "auto" ? inkFor(hex) : layer.color) : undefined })} />
          Outline
        </label>
        {layer.outline && <ColourPicker label="Outline colour" name="outline" value={layer.outline} onChange={(outline) => onChange({ ...layer, outline })} />}
      </div>
    </div>
  );
}

function ColourPicker({ label, name, value, onChange }: { label: string; name: string; value: string; onChange: (hex: string) => void }) {
  const own = !INKS.some(([ink]) => ink === value);
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <div className="mt-1 -ml-1.5 flex flex-wrap gap-1">
        {INKS.map(([ink, title]) => (
          <label key={ink} title={title} className="grid size-11 place-items-center rounded-full has-checked:ring-2 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-3 has-focus-visible:outline-blue">
            <input type="radio" name={name} className="sr-only" aria-label={title} checked={value === ink} onChange={() => onChange(ink)} />
            <span className="size-7.5 rounded-full border border-black/25" style={{ background: ink }} />
          </label>
        ))}
        <label title="Any colour" className={`relative grid size-11 place-items-center rounded-full has-focus-visible:outline-3 has-focus-visible:outline-blue ${own ? "ring-2 ring-ink ring-inset" : ""}`}>
          <input type="color" aria-label="Any colour" value={value.toLowerCase()} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          <span className="size-7.5 rounded-full border border-black/25" style={{ background: own ? value : "conic-gradient(#D62839,#F4B400,#0F7B5F,#2563EB,#7C3AED,#D62839)" }} />
        </label>
      </div>
    </fieldset>
  );
}

function ShapeTools({ layer, hex, onChange }: { layer: ShapeLayer; hex: string; onChange: (l: Layer) => void }) {
  return (
    <div className="space-y-4">
      <ColourPicker label={`${getShape(layer.shape).name} colour`} name="shape" value={layer.color === "auto" ? inkFor(hex) : layer.color} onChange={(color) => onChange({ ...layer, color })} />
      {getShape(layer.shape).fillable && (
        <label className="flex min-h-11 items-center gap-3 font-medium">
          <input type="checkbox" checked={!!layer.filled} onChange={(e) => onChange({ ...layer, filled: e.target.checked })} />
          Fill it in
        </label>
      )}
    </div>
  );
}

function ImageTools({ layer, onChange }: { layer: ImageLayer; onChange: (l: Layer) => void }) {
  const artwork = useStore((s) => s.artworks[layer.artworkId]);
  const before = useStore((s) => (artwork?.cutFrom ? s.artworks[artwork.cutFrom.id] : undefined));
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

  const cut = async () => {
    setNote("");
    // The same photo is only ever cut once.
    const done = Object.values(getState().artworks).find((a) => a.cutFrom?.id === artwork.id);
    if (done) return onChange(swapCut(layer, done, done.cutFrom!, false));
    setBusy(true);
    try {
      const made = await cutOut(artwork, await getOriginal(artwork.id));
      await addArtwork(made.artwork, made.file);
      onChange(swapCut(layer, made.artwork, made.artwork.cutFrom!, false));
    } catch (e) {
      setNote(e instanceof UploadError ? e.message : "The background could not be removed from this picture.");
    } finally {
      setBusy(false);
    }
  };

  const plain = artwork.backdrop !== "busy" && artwork.backdrop !== "clear";
  return (
    <div className="space-y-4">
      {(artwork.pages ?? 1) > 1 && <p className="text-sm text-quiet">This PDF has {artwork.pages} pages. We used page {artwork.page}. To use another one, save it as its own PDF.</p>}
      {plain && (
        <div>
          <label className="flex min-h-11 items-center gap-3 font-medium">
            <input type="checkbox" checked={layer.removeBg} disabled={busy} onChange={(e) => void toggle(e.target.checked)} />
            Remove plain background
          </label>
          {artwork.backdrop === "white" && layer.removeBg && <p className="text-sm text-quiet">We cleared the white background for you. Untick this to keep it.</p>}
        </div>
      )}
      {!artwork.vector && !artwork.cutFrom && artwork.backdrop !== "clear" && (
        <div>
          <button type="button" className="btn btn-quiet w-full" disabled={busy} onClick={() => void cut()}>
            {busy ? <LoaderCircle size={20} className="animate-spin" aria-hidden /> : <Scissors size={20} aria-hidden />}
            {busy ? "Cutting out…" : "Cut out the subject"}
          </button>
          <p className="mt-2 text-sm text-quiet">For photos of people, pets and things. It runs on your device, so your picture stays private. The first time loads about 8 MB.</p>
        </div>
      )}
      {before && artwork.cutFrom && (
        <button type="button" className="btn btn-quiet w-full" onClick={() => onChange(swapCut(layer, before, artwork.cutFrom!, true))}>
          <Undo2 size={20} aria-hidden /> Bring the background back
        </button>
      )}
      <p role="status" className="text-sm font-medium empty:hidden">{note}</p>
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
    <Note warn title={quality === "soft" ? "May look slightly soft" : artwork.sharp ? "This picture is blurry" : "Too small to print well"}>
      {artwork.sharp && <span className="block">It looks like a small picture that was enlarged, so it has less detail than its size suggests.</span>}
      {dpi} {artwork.sharp ? "real " : ""}dots per inch at this size. {quality === "soft" ? "It stays sharp" : "It prints acceptably"} up to {(width / 10).toFixed(1)} cm wide.
      {width >= 10 && (
        <button type="button" className="mt-1 block min-h-11 font-semibold underline underline-offset-4" onClick={() => onFix({ ...layer, w: width, h: (width * layer.h) / layer.w })}>
          Resize to {(width / 10).toFixed(1)} cm
        </button>
      )}
      {quality === "low" && <span className="block">A larger, sharper version of the file will also fix this.</span>}
    </Note>
  );
}

/** Letters shorter than this are hard to stitch cleanly. Confirm with the embroiderer. */
const MIN_STITCH_MM = 8;

/** The same size if it fits in the clear part, moved the shortest way into it. */
function sitIn(layer: Layer, clear: { x: number; y: number; w: number; h: number }) {
  const box = boundsOf(layer);
  const k = Math.min(1, clear.w / box.w, clear.h / box.h);
  const [w, h] = [(box.w * k) / 2, (box.h * k) / 2];
  return {
    w: layer.w * k, h: layer.h * k,
    x: Math.min(clear.x + clear.w - w, Math.max(clear.x + w, layer.x)), y: Math.min(clear.y + clear.h - h, Math.max(clear.y + h, layer.y)),
  };
}

function CrossingNote({ zone, side, onFix }: { zone: PrintZone; side: Side; onFix?: () => void }) {
  return (
    <Note warn title={zone.seam ? `This crosses the edge of the ${zone.name}` : `Part of this is over the ${zone.name}`}>
      {zone.seam ? `The print can show a line where it crosses. Move it fully onto the ${zone.name}, or away from it.` : `That part of the ${side} cannot be printed and will be left out, as you see in the picture.`}
      {onFix && <button type="button" className="block min-h-11 font-semibold underline underline-offset-4" onClick={onFix}>Move it clear</button>}
    </Note>
  );
}

const TooBigNote = ({ method }: { method: PrintMethod }) => (
  <Note warn title={`Too big for ${inSentence(method.name)}`}>The largest single print is about 30 × 40 cm. Make it smaller, or choose another method under Product.</Note>
);

function StitchNote({ layer }: { layer: Layer }) {
  if (layer.type === "image")
    return <Note title="Check this suits embroidery">Thread works for solid shapes and a few colours. For photos, gradients or fine lines, choose DTF print.</Note>;
  if (layer.type === "shape") return null;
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
