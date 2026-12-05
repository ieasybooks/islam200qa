// svg.tsx's drawings as the page's own <svg>: the web's colours are CSS custom properties, which
// CSS (style) can read and SVG's attributes can't.
import { useDir } from "./Dir";
import { DIRECTIONAL, ICONS, MARK, ring, type El, type IconProps, type MarkProps, type RingProps } from "./icons";

function el(e: El, i: number, filled: boolean) {
  const paint = filled || e.fill ? { fill: "currentColor", stroke: "none" } : { fill: "none", stroke: "currentColor" };
  if (e.t === "path") return <path key={i} d={e.d} {...paint} />;
  if (e.t === "rect") return <rect key={i} x={e.x} y={e.y} width={e.w} height={e.h} rx={e.rx} {...paint} />;
  return <circle key={i} cx={e.cx} cy={e.cy} r={e.r} {...paint} />;
}

export function Icon({ name, size = 20, color, stroke = 1.8 }: IconProps) {
  const icon = ICONS[name] as { fill?: boolean; els: El[] };
  const flip = useDir() === "rtl" && DIRECTIONAL.has(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color, flex: "none", display: "block", transform: flip ? "scaleX(-1)" : undefined }}
    >
      {icon.els.map((e, i) => el(e, i, !!icon.fill))}
    </svg>
  );
}

export function Mark({ height, color }: MarkProps) {
  return (
    <svg width={MARK.width(height)} height={height} viewBox={MARK.viewBox} aria-hidden="true" style={{ color, flex: "none", display: "block" }}>
      {MARK.fills.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
      <path d={MARK.stroke} fill="none" stroke="currentColor" strokeWidth={47} strokeMiterlimit={10} />
    </svg>
  );
}

export function Ring({ size = 28, value, track, color, width = 3.2 }: RingProps) {
  const { r, stroke, dash } = ring(width, value);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ transform: "rotate(-90deg)", flex: "none", display: "block" }}>
      <circle cx={50} cy={50} r={r} fill="none" style={{ stroke: track }} strokeWidth={stroke} />
      {dash && <circle cx={50} cy={50} r={r} fill="none" style={{ stroke: color }} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={dash} />}
    </svg>
  );
}
