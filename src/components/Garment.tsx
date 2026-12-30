import { useId, type ReactNode } from "react";
import type { GarmentKind, Side } from "@/lib/catalog";
import { inkFor } from "@/lib/design";

// Garments are drawn on a 1000-unit square. They stand in for product photography
// and keep the same geometry as the print areas in the catalogue. Artwork passed as
// children sits between the fabric and its folds, so creases fall across the print.

type Drawing = {
  /** Main silhouette. */
  body: string;
  /** Pieces behind the body, such as the inside of a collar or bag handles. */
  behind?: ReactNode;
  /** Soft shadows and highlights, blurred and clipped to the silhouette. */
  folds: ReactNode;
  lights: ReactNode;
  /** Seams, ribs and stitching. */
  seams: ReactNode;
  /** Pieces drawn above the artwork, such as a collar or drawstrings. */
  above?: ReactNode;
};

const mirror = (node: ReactNode) => (
  <>
    {node}
    <g transform="matrix(-1 0 0 1 1000 0)">{node}</g>
  </>
);

const TEE_BODY =
  "M398 150C362 168 320 182 284 197C238 217 208 252 182 298L88 446C83 455 86 463 94 468L214 532C223 537 231 534 236 525L277 446C283 570 279 740 270 884C269 896 275 902 286 904C420 922 580 922 714 904C725 902 731 896 730 884C721 740 717 570 723 446L764 525C769 534 777 537 786 532L906 468C914 463 917 455 912 446L818 298C792 252 762 217 716 197C680 182 638 168 602 150";

const LONG_BODY =
  "M392 188C356 204 318 216 286 232C234 258 212 304 200 366L122 806C119 822 124 830 138 834L196 848C210 851 218 846 221 832L290 498C294 610 290 720 284 812L288 884C289 894 295 898 304 899C430 912 570 912 696 899C705 898 711 894 712 884L716 812C710 720 706 610 710 498L779 832C782 846 790 851 804 848L862 834C876 830 881 822 878 806L800 366C788 304 766 258 714 232C682 216 644 204 608 188";

const teeFolds = (
  <>
    {mirror(
      <>
        <path d="M282 440C330 470 372 520 392 590C352 540 312 512 278 504Z" />
        <path d="M274 600C310 690 318 790 300 910L262 910Z" />
        <path d="M180 330C200 380 214 430 222 520L250 490L270 430C240 400 210 370 180 330Z" opacity=".7" />
      </>,
    )}
    <path d="M430 910C440 820 420 740 404 690C452 760 470 830 468 915Z" opacity=".7" />
    <path d="M590 912C596 850 612 800 640 750C632 810 634 860 640 910Z" opacity=".7" />
  </>
);

const teeLights = (
  <>
    <path d="M300 230C340 260 360 320 350 400C330 340 310 290 286 262Z" />
    <path d="M700 230C672 262 664 320 668 380C682 330 700 290 720 262Z" />
    <path d="M330 640C352 720 356 810 346 890C334 800 326 720 330 640Z" />
    <path d="M520 700C536 770 540 840 534 900C520 840 514 770 520 700Z" />
    <path d="M150 390C170 420 186 460 190 500L160 484C150 450 146 420 150 390Z" />
    <path d="M850 390C830 420 814 460 810 500L840 484C850 450 854 420 850 390Z" />
  </>
);

const longFolds = (
  <>
    {mirror(
      <>
        <path d="M292 500C340 530 372 580 384 650C348 596 318 572 290 560Z" />
        <path d="M240 330C262 400 262 470 236 560L200 700C196 600 206 440 240 330Z" />
        <path d="M150 700C180 720 210 720 240 706L228 770C196 776 168 766 146 748Z" opacity=".8" />
        <path d="M288 690C312 740 316 780 310 820L284 820Z" />
      </>,
    )}
    <path d="M420 815C430 770 420 730 404 700C444 740 462 780 460 815Z" opacity=".7" />
    <path d="M590 815C594 780 606 750 626 726C620 760 622 790 628 815Z" opacity=".7" />
  </>
);

const longLights = (
  <>
    {mirror(
      <>
        <path d="M212 380C196 470 180 580 160 690C176 640 200 560 218 470Z" />
        <path d="M306 250C340 280 356 330 350 400C334 350 316 310 294 284Z" />
      </>,
    )}
    <path d="M338 640C354 700 358 760 350 810C338 760 332 700 338 640Z" />
    <path d="M530 680C544 730 546 780 540 815C528 775 524 730 530 680Z" />
  </>
);

const Stitch = ({ d }: { d: string }) => (
  <path d={d} strokeDasharray="6 4" strokeWidth="1.8" opacity=".75" />
);

const armSeams = mirror(<path d="M284 197C262 262 258 360 277 446" strokeWidth="2.5" />);
const longArmSeams = mirror(<path d="M286 232C266 300 268 400 290 498" strokeWidth="2.5" />);

const teeSeams = (
  <>
    {armSeams}
    {mirror(<Stitch d="M98 440L230 511" />)}
    <Stitch d="M273 880C420 898 580 898 727 880" />
  </>
);

/** Knitted ribs drawn as short strokes along a band. */
function Ribs({ x1, x2, y1, y2, count, bow = 0 }: { x1: number; x2: number; y1: number; y2: number; count: number; bow?: number }) {
  let d = "";
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const x = x1 + (x2 - x1) * t;
    const lift = bow * 4 * t * (1 - t);
    d += `M${x.toFixed(1)} ${(y1 + lift).toFixed(1)}V${(y2 + lift).toFixed(1)}`;
  }
  return <path d={d} strokeWidth="1.6" opacity=".45" />;
}

const longSeams = (
  <>
    {longArmSeams}
    <path d="M285 818C430 832 570 832 715 818" strokeWidth="2.5" />
    <Ribs x1={288} x2={712} y1={820} y2={897} count={54} bow={11} />
    {mirror(
      <>
        <path d="M131 760L232 782" strokeWidth="2.5" />
        <path d="M146 766L136 830M160 769L150 834M174 772L164 838M188 775L178 842M202 778L192 845M216 781L206 846" strokeWidth="1.6" opacity=".45" />
      </>,
    )}
  </>
);

const insideNeck = (d: string) => (
  <>
    <path d={d} fill="var(--fabric)" />
    <path d={d} fill="#000" opacity=".38" />
  </>
);

const crewCollar = (outer: string, inner: string) => (
  <>
    <path d={`${outer}${inner}Z`} fill="var(--fabric)" />
    <path d={`${outer}${inner}Z`} fill="var(--shade)" opacity=".1" />
    <path d={outer} fill="none" stroke="var(--line)" strokeWidth="2.5" />
  </>
);

const TOTE_BODY =
  "M252 356C246 352 750 352 748 356C752 540 760 720 768 892C768 902 762 908 752 908C580 914 420 914 248 908C238 908 232 902 232 892C240 720 248 540 252 356Z";

const handle = (d: string, shade: number) => (
  <>
    <path d={d} fill="none" stroke="var(--fabric)" strokeWidth="34" />
    <path d={d} fill="none" stroke="#000" strokeOpacity={shade} strokeWidth="34" />
    <path d={d} fill="none" stroke="var(--line)" strokeDasharray="6 4" strokeWidth="1.8" transform="translate(0 11)" />
  </>
);

const tote: Drawing = {
  body: TOTE_BODY,
  behind: handle("M388 380C388 120 612 120 612 380", 0.22),
  folds: (
    <>
      <path d="M232 910C250 780 290 700 350 640C310 740 300 830 310 912Z" />
      <path d="M768 910C752 800 720 720 664 660C700 750 706 840 698 912Z" />
      <path d="M470 912C480 850 470 790 452 750C496 800 512 860 508 912Z" opacity=".6" />
      <path d="M250 352H750V384H250Z" opacity=".5" />
    </>
  ),
  lights: (
    <>
      <path d="M280 420C300 520 300 620 280 720C268 620 268 520 280 420Z" />
      <path d="M590 720C606 780 610 850 604 905C590 850 584 780 590 720Z" />
    </>
  ),
  seams: (
    <>
      <Stitch d="M250 396H750" />
      <path d="M250 400H750" strokeWidth="1.5" opacity=".5" />
    </>
  ),
  above: (
    <>
      {handle("M388 412V380C388 60 612 60 612 380V412", 0)}
      {[388, 612].map((x) => (
        <path key={x} d={`M${x - 13} 366H${x + 13}V408H${x - 13}ZL${x + 13} 408M${x + 13} 366L${x - 13} 408`} fill="none" stroke="var(--line)" strokeWidth="1.8" strokeDasharray="6 4" />
      ))}
    </>
  ),
};

const DRAWINGS: Record<GarmentKind, Partial<Record<Side, Drawing>>> = {
  tee: {
    front: {
      body: `${TEE_BODY}C584 214 416 214 398 150Z`,
      behind: insideNeck("M398 150C430 134 570 134 602 150C590 214 410 214 398 150Z"),
      folds: teeFolds,
      lights: teeLights,
      seams: teeSeams,
      above: crewCollar("M380 158C404 244 596 244 620 158", "L602 150C584 214 416 214 398 150"),
    },
    back: {
      body: `${TEE_BODY}C560 168 440 168 398 150Z`,
      folds: teeFolds,
      lights: teeLights,
      seams: teeSeams,
      above: crewCollar("M380 158C440 194 560 194 620 158", "L602 150C560 168 440 168 398 150"),
    },
  },
  polo: {
    front: {
      body: `${TEE_BODY}C560 190 440 190 398 150Z`,
      behind: insideNeck("M398 150C430 128 570 128 602 150L540 230H460Z"),
      folds: teeFolds,
      lights: teeLights,
      seams: teeSeams,
      above: (
        <>
          <path d="M474 206H526V392H474Z" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" />
          <path d="M474 206H526V392H474Z" fill="var(--shade)" opacity=".06" />
          {[262, 312, 362].map((y) => (
            <g key={y}>
              <circle cx="500" cy={y} r="8" fill="#F1F1F1" stroke="#00000055" strokeWidth="1.5" />
              <path d={`M497 ${y}H503`} stroke="#0008" strokeWidth="1.5" />
            </g>
          ))}
          <path d="M440 170L500 236L560 170L540 160H460Z" fill="#000" opacity=".3" />
          {mirror(
            <>
              <path d="M398 140C382 152 370 166 362 184L440 268C446 274 452 272 456 266L500 212C462 196 424 172 398 140Z" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" />
              <path d="M398 140C382 152 370 166 362 184L440 268C446 274 452 272 456 266L500 212C462 196 424 172 398 140Z" fill="var(--shade)" opacity=".1" />
            </>,
          )}
        </>
      ),
    },
    back: {
      body: `${TEE_BODY}C560 168 440 168 398 150Z`,
      folds: teeFolds,
      lights: teeLights,
      seams: teeSeams,
      above: (
        <>
          <path d="M398 138C440 126 560 126 602 138C618 154 628 172 634 192C560 222 440 222 366 192C372 172 382 154 398 138Z" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" />
          <path d="M398 138C440 126 560 126 602 138C618 154 628 172 634 192C560 222 440 222 366 192C372 172 382 154 398 138Z" fill="var(--shade)" opacity=".1" />
        </>
      ),
    },
  },
  sweatshirt: {
    front: {
      body: `${LONG_BODY}C588 246 412 246 392 188Z`,
      behind: insideNeck("M392 188C430 170 570 170 608 188C590 246 410 246 392 188Z"),
      folds: longFolds,
      lights: longLights,
      seams: longSeams,
      above: crewCollar("M368 198C396 286 604 286 632 198", "L608 188C588 246 412 246 392 188"),
    },
    back: {
      body: `${LONG_BODY}C560 206 440 206 392 188Z`,
      folds: longFolds,
      lights: longLights,
      seams: longSeams,
      above: crewCollar("M368 198C440 238 560 238 632 198", "L608 188C560 206 440 206 392 188"),
    },
  },
  hoodie: {
    front: {
      body: `${LONG_BODY}C588 246 412 246 392 188Z`,
      behind: (
        <>
          <path d="M366 214C340 120 410 62 500 62C590 62 660 120 634 214L500 330Z" fill="var(--fabric)" />
          <path d="M366 214C340 120 410 62 500 62C590 62 660 120 634 214L500 330Z" fill="var(--shade)" opacity=".12" />
          {insideNeck("M404 204C392 136 440 98 500 98C560 98 608 136 596 204L500 320Z")}
        </>
      ),
      folds: longFolds,
      lights: longLights,
      seams: longSeams,
      above: (
        <>
          {mirror(
            <>
              <path d="M372 150C346 190 344 226 372 256C410 298 462 322 500 336V300C456 272 414 236 404 188C400 168 392 150 372 150Z" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" />
              <path d="M372 150C346 190 344 226 372 256C410 298 462 322 500 336V300C456 272 414 236 404 188C400 168 392 150 372 150Z" fill="var(--shade)" opacity=".08" />
              <circle cx="462" cy="296" r="5" fill="#0009" />
              <path d="M462 296C452 322 456 344 450 372" fill="none" stroke="#EDEDED" strokeWidth="6" strokeLinecap="round" />
              <path d="M450 372L448 390" stroke="#8b8b8b" strokeWidth="7" strokeLinecap="round" />
            </>,
          )}
          <path d="M372 624H628L668 740V806H332V740Z" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M372 624H628L668 740V806H332V740Z" fill="var(--shade)" opacity=".05" />
          {mirror(<path d="M382 632L344 742" fill="none" stroke="var(--line)" strokeDasharray="6 4" strokeWidth="1.8" />)}
        </>
      ),
    },
    back: {
      body: `${LONG_BODY}C560 206 440 206 392 188Z`,
      folds: longFolds,
      lights: longLights,
      seams: longSeams,
      above: (
        <>
          <path d="M380 192C372 110 430 74 500 74C570 74 628 110 620 192C652 236 636 300 588 336C540 370 460 370 412 336C364 300 348 236 380 192Z" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" />
          <path d="M412 336C364 300 348 236 380 192C400 270 440 316 500 330C560 316 600 270 620 192C652 236 636 300 588 336C540 370 460 370 412 336Z" fill="var(--shade)" opacity=".16" />
          <path d="M500 76V362" stroke="var(--line)" strokeWidth="2" />
        </>
      ),
    },
  },
  cap: {
    front: {
      body: "M236 588C216 380 318 226 500 226C682 226 784 380 764 588C660 540 340 540 236 588Z",
      folds: (
        <>
          <path d="M230 590C210 400 290 270 380 240C310 330 290 450 304 580Z" />
          <path d="M770 590C790 400 710 270 620 240C690 330 710 450 696 580Z" />
          <path d="M236 588C340 520 660 520 764 588V548C660 500 340 500 236 548Z" opacity=".6" />
        </>
      ),
      lights: <path d="M400 270C440 250 540 246 580 262C540 300 440 310 390 330C380 310 386 286 400 270Z" />,
      seams: (
        <>
          <path d="M500 228V542" strokeWidth="2.5" opacity=".6" />
          {mirror(
            <>
              <path d="M500 228C392 250 344 380 348 555" strokeWidth="2.5" />
              <Stitch d="M494 236C400 262 356 386 358 552" />
              <circle cx="318" cy="392" r="7" strokeWidth="3" />
            </>,
          )}
        </>
      ),
      above: (
        <>
          <ellipse cx="500" cy="226" rx="17" ry="9" fill="var(--fabric)" stroke="var(--line)" strokeWidth="2.5" />
          <path d="M236 588C340 536 660 536 764 588C822 640 850 700 838 748C834 762 824 764 812 756C690 676 310 676 188 756C176 764 166 762 162 748C150 700 178 640 236 588Z" fill="var(--fabric)" />
          <path d="M236 588C340 536 660 536 764 588C784 606 800 624 812 644C680 580 320 580 188 644C200 624 216 606 236 588Z" fill="#000" opacity=".16" />
          <path d="M162 748C166 762 176 764 188 756C310 676 690 676 812 756C824 764 834 762 838 748C700 660 300 660 162 748Z" fill="#000" opacity=".22" />
          <path d="M236 588C340 536 660 536 764 588" fill="none" stroke="var(--line)" strokeWidth="3" />
          <g fill="none" stroke="var(--line)" strokeWidth="1.8" strokeDasharray="6 4" opacity=".8">
            <path d="M212 632C330 568 670 568 788 632" />
            <path d="M192 672C320 602 680 602 808 672" />
            <path d="M176 712C310 636 690 636 824 712" />
          </g>
        </>
      ),
    },
  },
  tote: { front: tote, back: tote },
};

const FULL_VIEW = "60 40 880 900";

export function Garment({
  kind,
  side = "front",
  hex,
  children,
  overlay,
  viewBox = FULL_VIEW,
  label,
  className,
  shadow = true,
}: {
  kind: GarmentKind;
  side?: Side;
  hex: string;
  children?: ReactNode;
  /** Drawn above everything, such as the studio's handles. */
  overlay?: ReactNode;
  viewBox?: string;
  label?: string;
  className?: string;
  shadow?: boolean;
}) {
  const id = useId().replace(/[^\w-]/g, "");
  const drawing = DRAWINGS[kind][side] ?? DRAWINGS[kind].front!;
  const dark = inkFor(hex) === "#FFFFFF";
  return (
    <svg
      viewBox={viewBox}
      overflow={viewBox === FULL_VIEW ? "visible" : "hidden"}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={
        {
          "--fabric": hex,
          "--shade": dark ? "#fff" : "#000",
          "--line": dark ? "rgba(255,255,255,.26)" : "rgba(0,0,0,.24)",
        } as React.CSSProperties
      }
    >
      <defs>
        <clipPath id={`${id}c`}>
          <path d={drawing.body} />
        </clipPath>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <filter id={`${id}s`} x="-20%" y="-20%" width="140%" height="150%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <linearGradient id={`${id}g`}>
          <stop offset="0" stopColor="#000" stopOpacity=".2" />
          <stop offset=".28" stopColor="#000" stopOpacity="0" />
          <stop offset=".7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".24" />
        </linearGradient>
      </defs>
      {shadow && (
        <path d={drawing.body} transform="translate(0 22)" fill="#000" opacity=".2" filter={`url(#${id}s)`} />
      )}
      {drawing.behind}
      <path d={drawing.body} fill={hex} />
      {children}
      <g clipPath={`url(#${id}c)`} pointerEvents="none">
        <rect width="1000" height="1000" fill={`url(#${id}g)`} />
        <g filter={`url(#${id}b)`}>
          <g fill="#000" opacity={dark ? 0.36 : 0.15}>{drawing.folds}</g>
          <g fill="#fff" opacity={dark ? 0.11 : 0.34}>{drawing.lights}</g>
        </g>
      </g>
      <g fill="none" stroke="var(--line)" pointerEvents="none">{drawing.seams}</g>
      <path d={drawing.body} fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="1.5" pointerEvents="none" />
      <g pointerEvents="none">{drawing.above}</g>
      {overlay}
    </svg>
  );
}
