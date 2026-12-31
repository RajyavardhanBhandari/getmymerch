import { useId } from "react";
import { METHODS, type MethodId } from "@/lib/price-list";

const W = 400, H = 250;
const word = { x: W / 2, y: 152, textAnchor: "middle" as const, fontSize: 92, fontWeight: 700, letterSpacing: -4, style: { fontFamily: "var(--font-display)" } };

/** Each picture is drawn finished. Only the tool and the part it has reached are animated. */
const PICTURES: Record<Exclude<MethodId, "uv">, (id: string) => React.ReactNode> = {
  embroidery: (id) => (
    <>
      <rect width={W} height={H} fill="#1F4D3A" />
      <pattern id={`${id}h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="5" height="5" fill="#FFD9A0" /><path d="M0 0v5" stroke="#C98A3A" strokeWidth="1.6" /></pattern>
      <text {...word} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="5 4">sewn</text>
      <g className="make-reveal" style={{ clipPath: "inset(0)" }}><text {...word} fill={`url(#${id}h)`} stroke="#C98A3A" strokeWidth="2.5" strokeDasharray="5 1.5">sewn</text></g>
      <g className="make-tool"><g className="make-stitch"><path d="M0-250h12v170l-6 130-6-130Z" transform="translate(-6 100)" fill="#E6E8EC" /><path d="M0-150C40-220-20-240 14-330" transform="translate(0 100)" fill="none" stroke="#FFD9A0" strokeWidth="3" /></g></g>
    </>
  ),
  screen: () => (
    <>
      <rect width={W} height={H} fill="#F3B7C6" />
      <rect x="42" y="40" width={W - 84} height={H - 80} rx="6" fill="#fff" fillOpacity=".35" stroke="#7A4B2A" strokeWidth="12" />
      <text {...word} fill="none" stroke="#111" strokeOpacity=".3" strokeWidth="1.5">bold</text>
      <g className="make-reveal" style={{ clipPath: "inset(0)" }}><text {...word} fill="#2563EB">bold</text></g>
      <g className="make-tool"><rect x="-13" y="52" width="26" height={H - 104} rx="4" fill="#7A4B2A" /><rect x="-19" y="58" width="8" height={H - 116} rx="3" fill="#111" /></g>
    </>
  ),
  dtf: (id) => (
    <>
      <rect width={W} height={H} fill="#1B1B1D" />
      <linearGradient id={`${id}g`}><stop stopColor="#FF6B35" /><stop offset=".5" stopColor="#F6BE1E" /><stop offset="1" stopColor="#6FB4FF" /></linearGradient>
      <text {...word} fill={`url(#${id}g)`}>vivid</text>
      <g className="make-peel"><rect x="50" y="48" width={W - 100} height={H - 96} rx="8" fill="#EDF3FA" fillOpacity=".82" /><text {...word} fill={`url(#${id}g)`} opacity=".45">vivid</text><path d={`M${W - 50} 48h-46l46 46Z`} fill="#fff" /></g>
    </>
  ),
  engraving: () => (
    <>
      <rect width={W} height={H} fill="#2457D6" />
      <g className="make-reveal" style={{ clipPath: "inset(0)" }}><text {...word} y={word.y + 1.5} fill="#0B2E86">etched</text><text {...word} fill="#D5D9E2">etched</text></g>
      <g className="make-tool"><path d="M0-40V125" stroke="#FF6B35" strokeWidth="3" /><circle cy="125" r="20" fill="#FF6B35" fillOpacity=".35" /><circle cy="125" r="6" fill="#fff" /></g>
    </>
  ),
};

const SHOWN = ["dtf", "embroidery", "screen", "engraving"] as const;

/** Four short loops that show what each print method does. They run only while on screen. */
export function Methods() {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <section className="wrap py-16 md:py-24">
      <div data-rise className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2>Watch it being made</h2>
        <p className="max-w-[44ch] text-lg text-quiet">You pick the method in the studio. The preview shows its finish, and the price follows.</p>
      </div>
      <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:mt-10 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
        {SHOWN.map((m, i) => (
          <li key={m} data-rise style={{ "--i": i } as React.CSSProperties} className="w-[78vw] max-w-xs shrink-0 snap-center md:w-auto">
            <div data-play="off" className="overflow-hidden rounded-panel" style={{ "--wait": `${i * -1.3}s` } as React.CSSProperties}>
              <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="make block w-full">{PICTURES[m](id + m)}</svg>
            </div>
            <h3 className="mt-4 text-xl">{METHODS[m].name}</h3>
            <p className="mt-1 text-quiet">{METHODS[m].note}</p>
            <p className="mt-1.5 text-sm font-medium">{METHODS[m].min === 1 ? "From one piece" : `From ${METHODS[m].min} pieces`}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
