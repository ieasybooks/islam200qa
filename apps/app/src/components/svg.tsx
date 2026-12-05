import { Circle, Path, Rect, Svg } from "react-native-svg";
import { useDir } from "./Dir";
import { DIRECTIONAL, ICONS, MARK, ring, type El, type IconProps, type MarkProps, type RingProps } from "./icons";

function el(e: El, i: number, color: string, filled: boolean) {
  const paint = filled || e.fill ? { fill: color } : { fill: "none", stroke: color };
  if (e.t === "path") return <Path key={i} d={e.d} {...paint} />;
  if (e.t === "rect") return <Rect key={i} x={e.x} y={e.y} width={e.w} height={e.h} rx={e.rx} {...paint} />;
  return <Circle key={i} cx={e.cx} cy={e.cy} r={e.r} {...paint} />;
}

export function Icon({ name, size = 20, color, stroke = 1.8 }: IconProps) {
  const icon = ICONS[name] as { fill?: boolean; els: El[] };
  const flip = useDir() === "rtl" && DIRECTIONAL.has(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      {icon.els.map((e, i) => el(e, i, color, !!icon.fill))}
    </Svg>
  );
}

export function Mark({ height, color }: MarkProps) {
  return (
    <Svg width={MARK.width(height)} height={height} viewBox={MARK.viewBox}>
      {MARK.fills.map((d) => (
        <Path key={d} d={d} fill={color} />
      ))}
      <Path d={MARK.stroke} fill="none" stroke={color} strokeWidth={47} strokeMiterlimit={10} />
    </Svg>
  );
}

export function Ring({ size = 28, value, track, color, width = 3.2 }: RingProps) {
  const { r, stroke, dash } = ring(width, value);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: [{ rotate: "-90deg" }] }}>
      <Circle cx={50} cy={50} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      {dash && <Circle cx={50} cy={50} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={dash} />}
    </Svg>
  );
}
