// The mountain band: five snow peaks (after Panchachuli, seen from Munsiyari in
// Kumaon), a line of deodar trees, and a snow slope that melts into the page.
// Pure decoration, so it is hidden from screen readers.
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { color } from '../lib/theme';

const W = 400;
const H = 140;

// The far range: [x, y] points from left to right; lower y = taller peak.
const PEAKS: [number, number][] = [
  [0, 78],
  [34, 66],
  [62, 48],
  [86, 60],
  [114, 34],
  [142, 56],
  [170, 24],
  [196, 50],
  [224, 30],
  [252, 54],
  [282, 40],
  [316, 64],
  [356, 56],
  [400, 70],
];
const SUMMITS = [2, 4, 6, 8, 10]; // the five snow-capped peaks

// The forest line, a gentle wave.
const forestY = (x: number) => 104 + 4 * Math.sin(x / 38) + 2 * Math.sin(x / 13);
const TREES = Array.from({ length: 34 }, (_, i) => 6 + i * 11.8 + (i % 3) * 2);

function snowCap([x, y]: [number, number], i: number) {
  const [lx, ly] = PEAKS[i - 1];
  const [rx, ry] = PEAKS[i + 1];
  // A cap a fifth of the way down each side, with a ragged lower edge.
  const a = 0.2;
  const L = [x + (lx - x) * a, y + (ly - y) * a];
  const R = [x + (rx - x) * a, y + (ry - y) * a];
  return `${L[0]},${L[1]} ${x},${y} ${R[0]},${R[1]} ${x + 3},${(y + R[1]) / 2 + 3} ${x - 2},${(y + L[1]) / 2 + 4}`;
}

export function Ridge({ height = 140 }: { height?: number }) {
  const far = `M0 ${H} ` + PEAKS.map(([x, y]) => `L${x} ${y}`).join(' ') + ` L${W} ${H} Z`;
  let forest = `M0 ${H} L0 ${forestY(0)}`;
  for (let x = 10; x <= W; x += 10) forest += ` L${x} ${forestY(x).toFixed(1)}`;
  forest += ` L${W} ${H} Z`;

  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
        <Path d={far} fill={color.peak} />
        {SUMMITS.map((i) => (
          <Polygon key={i} points={snowCap(PEAKS[i], i)} fill={color.surface} />
        ))}
        <Path d="M0 140 L0 96 Q50 82 100 92 T200 88 T300 94 T400 86 L400 140 Z" fill={color.hill} />
        <Path d={forest} fill={color.deodar} />
        {TREES.map((x, i) => {
          const y = forestY(x);
          const h = 13 + (i % 4) * 3;
          // A deodar: two stacked tiers, narrow at the top.
          return (
            <Path
              key={x}
              d={`M${x - 5} ${y + 2} L${x} ${y - h * 0.55} L${x + 5} ${y + 2} Z M${x - 3.5} ${y - h * 0.35} L${x} ${y - h} L${x + 3.5} ${y - h * 0.35} Z`}
              fill={color.deodar}
            />
          );
        })}
        <Path d="M0 140 L0 124 Q100 112 200 120 T400 116 L400 140 Z" fill={color.bg} />
      </Svg>
    </View>
  );
}

// A thin Aipan-style strip: white rice-paste dots and diamonds on red ochre (geru),
// the folk floor art of Kumaon. Decoration only.
export function Aipan({ height = 18 }: { height?: number }) {
  const n = 24;
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height={height} viewBox={`0 0 ${n * 20} 18`} preserveAspectRatio="xMidYMid slice">
        <Rect x={0} y={0} width={n * 20} height={18} fill={color.geru} />
        <Path d={`M0 3 H${n * 20} M0 15 H${n * 20}`} stroke={color.surface} strokeWidth={1} strokeDasharray="1 3" />
        {Array.from({ length: n }, (_, i) => (
          <Polygon
            key={i}
            points={`${i * 20 + 10},5 ${i * 20 + 14},9 ${i * 20 + 10},13 ${i * 20 + 6},9`}
            fill="none"
            stroke={color.surface}
            strokeWidth={1.2}
          />
        ))}
        {Array.from({ length: n }, (_, i) => (
          <Circle key={`d${i}`} cx={i * 20} cy={9} r={1.4} fill={color.surface} />
        ))}
      </Svg>
    </View>
  );
}
