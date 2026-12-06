// Photo-style vector drawings for every ingredient layer (side view).
// Realism comes from layered gradients, irregular organic outlines (smoothed random
// blobs), contact shadows, gloss highlights and surface texture - still pure SVG, so it
// stays crisp on every screen, costs no image decoding and adds ~0 KB to the bundle.
import { Image } from 'expo-image';
import { memo, useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ING } from '../data/ingredients';
import { LAYER_IMG } from '../data/layerAssets';

// ---- Real photo layers (cut from Your Way's own menu photos by scripts/make_layers.py) ----
export const breadPhoto = (bread: string, top: boolean, toasted: boolean) => {
  const k = `bread_${top ? 'top' : 'bot'}_${bread}${toasted ? '_t' : ''}`;
  return LAYER_IMG[k] ? k : null;
};
const PROTEIN_ALIAS: Record<string, string> = { mix: 'mix-meat', bbq: 'bbq-chicken', pepperoni: 'italian-melt' };
export const proteinPhoto = (itemId: string) => {
  const id = itemId.replace(/^(sw|sl|ts)-/, '');
  const k = `protein_${PROTEIN_ALIAS[id] ?? id}`;
  return LAYER_IMG[k] ? k : null;
};
export const photoRatio = (k: string) => LAYER_IMG[k].ratio;
export const Photo = memo(({ k, w, h, flip }: { k: string; w: number; h: number; flip?: boolean }) => (
  <Image
    source={LAYER_IMG[k].src}
    style={{ width: w, height: h, transform: flip ? [{ scaleX: -1 }] : undefined }}
    contentFit="fill"
    cachePolicy="memory-disk"
    transition={0}
    accessible={false}
  />
));

const rng = (seed: number) => {
  let x = seed % 233280;
  return () => (x = (x * 9301 + 49297) % 233280) / 233280;
};
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const f = (n: number) => Math.round(n * 10) / 10;
type Pt = [number, number];
type R = () => number;

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  return `#${((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`;
}

/** Smooth closed curve through points (Catmull-Rom -> cubic Bezier). */
function curve(p: Pt[]) {
  const n = p.length;
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
/** Organic lump: an ellipse with a randomly wobbling outline. */
function blob(r: R, cx: number, cy: number, rx: number, ry: number, n = 10, j = 0.16) {
  return curve(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const k = 1 + (r() - 0.5) * 2 * j;
      return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as Pt;
    }),
  );
}
/** Ellipse as a path, so rings can be cut with fillRule="evenodd". */
const ell = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f(cx - rx)} ${f(cy)} a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0 a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`;

/** SVG ids are global on web, so every drawing gets its own prefix. */
function useG() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (k: string) => `${k}${id}`;
}

export type ProteinStyle = { shape: 'chunks' | 'strips' | 'fold' | 'slabs' | 'scoop' | 'omelette'; color: string; accent: string; kind?: 'bbq' | 'spicy' | 'salami' };

export function proteinStyle(itemId: string): ProteinStyle | null {
  const id = itemId.replace(/^(sw|sl|ts)-/, '');
  if (id.includes('veg')) return null;
  if (id.includes('bbq')) return { shape: 'chunks', color: '#A0461F', accent: '#4A1A0A', kind: 'bbq' };
  if (id.includes('spicy') || id.includes('zinger')) return { shape: 'chunks', color: '#D98A3A', accent: '#8C3610', kind: 'spicy' };
  if (id.includes('chicken') || id.includes('grand')) return { shape: 'chunks', color: '#E8BE84', accent: '#9A6026' };
  if (id.includes('steak') || id.includes('beef')) return { shape: 'strips', color: '#7A4128', accent: '#2E150A' };
  if (id.includes('tuna')) return { shape: 'scoop', color: '#E6D3AE', accent: '#BFA27A' };
  if (id.includes('halloumi')) return { shape: 'slabs', color: '#FBF5E6', accent: '#A8692C' };
  if (id.includes('omelette')) return { shape: 'omelette', color: '#F7D04E', accent: '#D99A2B' };
  if (id.includes('italian') || id.includes('mix') || id.includes('pepperoni')) return { shape: 'fold', color: '#B8323A', accent: '#7A1A20', kind: 'salami' };
  return { shape: 'fold', color: '#F0C2B0', accent: '#C98C74' }; // turkey & co
}

type P = { w: number; h: number };

const CRUMB: Record<string, string> = { white: '#FBEBCB', wheat: '#E2C08F', multigrain: '#D9B88A', oregano: '#F6E2BA' };
const crumbOf = (grain: string, toasted: boolean) => shade(CRUMB[grain] ?? '#F8E6C4', toasted ? -0.1 : 0);

/** Little air holes of the cut bread face. */
function Holes({ r, x, y, w, h, color, n }: { r: R; x: number; y: number; w: number; h: number; color: string; n: number }) {
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Ellipse key={i} cx={f(x + r() * w)} cy={f(y + r() * h)} rx={f(0.6 + r() * 1.6)} ry={f(0.4 + r() * 0.8)} fill={color} opacity={0.55} />
      ))}
    </G>
  );
}

export const BreadBottom = memo(({ w, h, color, toasted, grain }: P & { color: string; toasted: boolean; grain: string }) => {
  const g = useG();
  const r = rng(hash(grain) + 3);
  const c = toasted ? shade(color, -0.12) : color;
  const crumb = crumbOf(grain, toasted);
  const shell = `M2 7 H${w - 2} C${w + 1} ${h * 0.45} ${w - 4} ${h - 2} ${w - 24} ${h - 1} H24 C4 ${h - 2} -1 ${h * 0.45} 2 7Z`;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={g('c')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(c, 0.06)} />
          <Stop offset="0.45" stopColor={c} />
          <Stop offset="1" stopColor={shade(c, -0.32)} />
        </LinearGradient>
        <LinearGradient id={g('e')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#2A1203" stopOpacity={0.4} />
          <Stop offset="0.14" stopColor="#2A1203" stopOpacity={0} />
          <Stop offset="0.86" stopColor="#2A1203" stopOpacity={0} />
          <Stop offset="1" stopColor="#2A1203" stopOpacity={0.4} />
        </LinearGradient>
        <LinearGradient id={g('k')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(crumb, 0.04)} />
          <Stop offset="1" stopColor={shade(crumb, -0.1)} />
        </LinearGradient>
      </Defs>
      <Path d={shell} fill={`url(#${g('c')})`} />
      <Path d={shell} fill={`url(#${g('e')})`} />
      {/* fine crust pores */}
      {Array.from({ length: Math.floor(w / 6) }, (_, i) => (
        <Circle key={i} cx={f(14 + r() * (w - 28))} cy={f(14 + r() * (h - 20))} r={f(0.5 + r() * 0.8)} fill={shade(c, -0.25)} opacity={0.3} />
      ))}
      {/* the soft cut face, seen from just above */}
      <Rect x={2} y={1} width={w - 4} height={10} rx={5} fill={`url(#${g('k')})`} stroke={shade(c, -0.08)} strokeWidth={1} />
      <Holes r={r} x={8} y={3} w={w - 16} h={6} color={shade(crumb, -0.22)} n={Math.floor(w / 5)} />
      <Grains r={r} w={w} y0={14} y1={h - 8} grain={grain} toasted={toasted} n={Math.floor(w / 14)} />
    </Svg>
  );
});

export const BreadTop = memo(({ w, h, color, toasted, grain }: P & { color: string; toasted: boolean; grain: string }) => {
  const g = useG();
  const r = rng(hash(grain) + 41);
  const c = toasted ? shade(color, -0.16) : color;
  const crumb = crumbOf(grain, toasted);
  const dome = `M0 ${h - 9} C0 ${h * 0.22} ${w * 0.07} 3 ${w * 0.22} 2 H${w * 0.78} C${w * 0.93} 3 ${w} ${h * 0.22} ${w} ${h - 9} Q${w} ${h - 2} ${w - 9} ${h - 2} H9 Q0 ${h - 2} 0 ${h - 9}Z`;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <RadialGradient id={g('d')} cx="46%" cy="18%" rx="70%" ry="95%">
          <Stop offset="0" stopColor={shade(c, 0.17)} />
          <Stop offset="0.5" stopColor={c} />
          <Stop offset="1" stopColor={shade(c, -0.3)} />
        </RadialGradient>
        <LinearGradient id={g('b')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.62" stopColor="#2A1203" stopOpacity={0} />
          <Stop offset="1" stopColor="#2A1203" stopOpacity={0.38} />
        </LinearGradient>
        <RadialGradient id={g('s')} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={dome} fill={`url(#${g('d')})`} />
      <Path d={dome} fill={`url(#${g('b')})`} />
      {/* crust pores */}
      {Array.from({ length: Math.floor(w / 4) }, (_, i) => {
        const x = w * 0.08 + r() * w * 0.84;
        const top = x < w * 0.2 || x > w * 0.8 ? h * 0.36 : h * 0.14;
        return <Circle key={i} cx={f(x)} cy={f(top + r() * (h * 0.78 - top))} r={f(0.4 + r() * 0.9)} fill={shade(c, -0.28)} opacity={0.28} />;
      })}
      {/* baker's scoring: the opened cuts show paler crumb */}
      {[0.2, 0.4, 0.6, 0.8].map((x, i) => {
        const cx = w * x + (r() - 0.5) * 6;
        const d = `M${f(cx - 15)} ${f(h * 0.5)} Q${f(cx)} ${f(h * 0.26)} ${f(cx + 16)} ${f(h * 0.3)}`;
        return (
          <G key={i}>
            <Path d={d} stroke={shade(c, -0.3)} strokeWidth={5.5} fill="none" strokeLinecap="round" opacity={0.45} />
            <Path d={d} stroke={shade(crumb, toasted ? -0.12 : -0.02)} strokeWidth={2.6} fill="none" strokeLinecap="round" transform="translate(0,-1)" opacity={0.9} />
          </G>
        );
      })}
      {toasted && (
        <G>
          {[0.14, 0.32, 0.5, 0.68, 0.86].map((x) => (
            <G key={x}>
              <Path d={`M${f(w * x - 6)} ${f(h * 0.14)} L${f(w * x + 16)} ${f(h * 0.82)}`} stroke="#2A1003" strokeWidth={8} strokeLinecap="round" opacity={0.16} />
              <Path d={`M${f(w * x - 6)} ${f(h * 0.14)} L${f(w * x + 16)} ${f(h * 0.82)}`} stroke="#2A1003" strokeWidth={3} strokeLinecap="round" opacity={0.38} />
            </G>
          ))}
        </G>
      )}
      <Ellipse cx={f(w * 0.4)} cy={f(h * 0.22)} rx={f(w * 0.3)} ry={f(h * 0.12)} fill={`url(#${g('s')})`} />
      <Grains r={r} w={w} y0={h * 0.12} y1={h * 0.6} grain={grain} toasted={toasted} n={Math.floor(w / 5)} />
      {/* thin strip of crumb where the roll was sliced */}
      <Rect x={5} y={h - 6} width={w - 10} height={5} rx={2.5} fill={crumb} stroke={shade(c, -0.1)} strokeWidth={0.8} />
      <Holes r={r} x={10} y={h - 5} w={w - 20} h={3} color={shade(crumb, -0.22)} n={Math.floor(w / 9)} />
    </Svg>
  );
});

/** Seeds / oats (multigrain) and herbs + parmesan (oregano) baked onto the crust. */
function Grains({ r, w, y0, y1, grain, toasted, n }: { r: R; w: number; y0: number; y1: number; grain: string; toasted: boolean; n: number }) {
  if (grain !== 'multigrain' && grain !== 'oregano') return null;
  return (
    <G>
      {Array.from({ length: n }, (_, i) => {
        const x = w * 0.1 + r() * w * 0.8;
        const y = y0 + r() * (y1 - y0);
        const a = Math.round(r() * 180);
        if (grain === 'multigrain') {
          const oat = i % 4 !== 0;
          return (
            <Ellipse
              key={i}
              cx={f(x)}
              cy={f(y)}
              rx={oat ? 3.2 : 2}
              ry={oat ? 1.4 : 1.1}
              fill={oat ? (toasted ? '#D9B57A' : '#EEDAAE') : '#3E2C1E'}
              stroke={oat ? '#B88A50' : '#1E140C'}
              strokeWidth={0.4}
              transform={`rotate(${a} ${f(x)} ${f(y)})`}
            />
          );
        }
        return i % 3 === 0 ? (
          <Path key={i} d={blob(r, x, y, 2.2, 1.6, 6, 0.3)} fill={toasted ? '#E2B061' : '#FFF0C4'} stroke="#C99A4E" strokeWidth={0.3} />
        ) : (
          <Rect key={i} x={f(x)} y={f(y)} width={2.4} height={1} rx={0.5} fill={i % 2 ? '#3E6B22' : '#56842F'} transform={`rotate(${a} ${f(x)} ${f(y)})`} />
        );
      })}
    </G>
  );
}

export const Protein = memo(({ w, h, s, seed = 1 }: P & { s: ProteinStyle; seed?: number }) => {
  const g = useG();
  const r = rng(seed * 97 + hash(s.shape));
  const grad = (
    <Defs>
      <RadialGradient id={g('p')} cx="45%" cy="35%" rx="60%" ry="65%">
        <Stop offset="0" stopColor={shade(s.color, 0.16)} />
        <Stop offset="0.55" stopColor={s.color} />
        <Stop offset="1" stopColor={s.accent} />
      </RadialGradient>
      <LinearGradient id={g('f')} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={shade(s.color, -0.14)} />
        <Stop offset="0.5" stopColor={shade(s.color, 0.07)} />
        <Stop offset="1" stopColor={shade(s.color, -0.14)} />
      </LinearGradient>
      <LinearGradient id={g('v')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={shade(s.color, 0.08)} />
        <Stop offset="0.6" stopColor={s.color} />
        <Stop offset="1" stopColor={s.accent} />
      </LinearGradient>
    </Defs>
  );
  const fillP = `url(#${g('p')})`;
  let body: React.ReactNode;
  switch (s.shape) {
    case 'chunks': {
      // grilled chicken pieces: browned edges, paler juicy centre, sear lines, gloss
      const n = Math.ceil(w / 24) + 1;
      const pieces = Array.from({ length: n }, (_, i) => ({
        cx: ((i + 0.5) / n) * w + (r() - 0.5) * 8,
        cy: h / 2 + (r() - 0.5) * 3,
        rx: 15 + r() * 7,
        ry: h / 2 - 1 - r() * 3,
        d: 0,
      }));
      const order = [...pieces.filter((_, i) => i % 2 === 0), ...pieces.filter((_, i) => i % 2 === 1)];
      body = order.map((p, i) => {
        const d = blob(r, p.cx, p.cy, p.rx, p.ry, 9, 0.18);
        return (
          <G key={i}>
            <Path d={d} fill="#1E0C04" opacity={0.28} transform="translate(1.5,2)" />
            <Path d={d} fill={fillP} />
            <Path d={`M${f(p.cx - p.rx * 0.6)} ${f(p.cy - 2)} q${f(p.rx * 0.3)} -2 ${f(p.rx * 0.6)} 0 t${f(p.rx * 0.5)} 0`} stroke={shade(s.color, 0.22)} strokeWidth={0.9} fill="none" opacity={0.6} />
            <Path d={`M${f(p.cx - p.rx * 0.4)} ${f(p.cy + p.ry * 0.35)} l${f(p.rx * 0.5)} ${f(-p.ry * 0.5)}`} stroke={s.accent} strokeWidth={1.8} strokeLinecap="round" opacity={0.45} />
            <Ellipse cx={f(p.cx - p.rx * 0.3)} cy={f(p.cy - p.ry * 0.5)} rx={f(p.rx * 0.35)} ry={1.4} fill="#FFFFFF" opacity={s.kind === 'bbq' ? 0.45 : 0.22} />
            {s.kind === 'spicy' &&
              Array.from({ length: 4 }, (_, k) => <Circle key={k} cx={f(p.cx + (r() - 0.5) * p.rx * 1.4)} cy={f(p.cy + (r() - 0.5) * p.ry)} r={0.8} fill="#8E1B12" opacity={0.8} />)}
          </G>
        );
      });
      break;
    }
    case 'strips': {
      // shaved steak / pulled beef: many thin seared shreds, glistening
      const n = Math.floor(w / 9);
      body = Array.from({ length: n }, (_, i) => {
        const cx = r() * w;
        const cy = 4 + r() * (h - 8);
        const rx = 12 + r() * 12;
        const ry = 2.5 + r() * 3;
        const a = Math.round((r() - 0.5) * 30);
        const d = blob(r, cx, cy, rx, ry, 8, 0.2);
        return (
          <G key={i} transform={`rotate(${a} ${f(cx)} ${f(cy)})`}>
            <Path d={d} fill="#140803" opacity={0.3} transform="translate(0.8,1.4)" />
            <Path d={d} fill={i % 3 ? fillP : `url(#${g('v')})`} />
            <Path d={`M${f(cx - rx * 0.5)} ${f(cy - ry * 0.3)} h${f(rx * 0.7)}`} stroke="#FFFFFF" strokeWidth={0.7} opacity={0.35} strokeLinecap="round" />
          </G>
        );
      });
      break;
    }
    case 'fold': {
      // thin deli slices draped in folds
      const n = Math.ceil(w / 28);
      const seg = w / n;
      body = Array.from({ length: n }, (_, i) => {
        const x0 = i * seg - 5;
        const x1 = x0 + seg + 10;
        const top = 1 + r() * 4;
        const d = `M${f(x0)} ${h - 2} C${f(x0 - 2)} ${f(top + 4)} ${f(x0 + seg * 0.3)} ${f(top)} ${f((x0 + x1) / 2)} ${f(top)} C${f(x1 - seg * 0.3)} ${f(top)} ${f(x1 + 2)} ${f(top + 4)} ${f(x1)} ${h - 2} Q${f((x0 + x1) / 2)} ${h - 6} ${f(x0)} ${h - 2}Z`;
        return (
          <G key={i}>
            <Path d={d} fill="#2A0E08" opacity={0.22} transform="translate(1.5,1.5)" />
            <Path d={d} fill={`url(#${g('f')})`} stroke={s.accent} strokeWidth={0.8} strokeOpacity={0.5} />
            {s.kind === 'salami'
              ? Array.from({ length: 6 }, (_, k) => (
                  <Ellipse key={k} cx={f(x0 + 5 + r() * (x1 - x0 - 10))} cy={f(top + 4 + r() * (h - top - 10))} rx={f(0.9 + r() * 1.1)} ry={f(0.7 + r() * 0.7)} fill={k % 3 ? '#F3D3C7' : '#2A1412'} opacity={0.85} />
                ))
              : <Path d={`M${f(x0 + 6)} ${f(top + 6)} Q${f((x0 + x1) / 2)} ${f(top + 3)} ${f(x1 - 6)} ${f(top + 6)}`} stroke="#FFFFFF" strokeWidth={1} fill="none" opacity={0.35} />}
          </G>
        );
      });
      break;
    }
    case 'slabs': {
      // grilled halloumi: creamy slabs with charred grill stripes
      const n = Math.max(3, Math.round(w / 52));
      const sw = w / n;
      body = Array.from({ length: n }, (_, i) => {
        const x = i * sw + 1;
        const d = curve([
          [x + 3, 3 + r() * 2],
          [x + sw / 2, 2],
          [x + sw - 3, 3 + r() * 2],
          [x + sw - 1, h / 2],
          [x + sw - 3, h - 3],
          [x + sw / 2, h - 2],
          [x + 3, h - 3],
          [x + 1, h / 2],
        ]);
        return (
          <G key={i}>
            <Path d={d} fill="#3A2210" opacity={0.2} transform="translate(1.2,1.5)" />
            <Path d={d} fill={`url(#${g('v')})`} stroke="#D49A55" strokeWidth={1.4} />
            {[0.3, 0.62].map((k) => (
              <G key={k}>
                <Path d={`M${f(x + sw * k - 4)} 4 L${f(x + sw * k + 6)} ${h - 4}`} stroke="#7A3E14" strokeWidth={6} opacity={0.25} strokeLinecap="round" />
                <Path d={`M${f(x + sw * k - 4)} 4 L${f(x + sw * k + 6)} ${h - 4}`} stroke="#5A2A0C" strokeWidth={2.4} opacity={0.75} strokeLinecap="round" />
              </G>
            ))}
          </G>
        );
      });
      break;
    }
    case 'scoop': {
      // tuna mayo: flaky creamy heap
      const n = Math.ceil(w / 15);
      body = (
        <G>
          {Array.from({ length: n }, (_, i) => {
            const cx = ((i + 0.5) / n) * w + (r() - 0.5) * 6;
            const d = blob(r, cx, h / 2 + 1, 11 + r() * 5, h / 2 - 1.5, 10, 0.22);
            return (
              <G key={i}>
                <Path d={d} fill="#5A4426" opacity={0.18} transform="translate(1,1.5)" />
                <Path d={d} fill={fillP} />
              </G>
            );
          })}
          {Array.from({ length: Math.floor(w / 5) }, (_, i) => {
            const x = r() * w;
            const y = 4 + r() * (h - 8);
            return <Path key={i} d={`M${f(x)} ${f(y)} q2 ${f((r() - 0.5) * 3)} ${f(3 + r() * 3)} 0`} stroke={i % 2 ? '#B08E62' : '#FFF8E8'} strokeWidth={1} fill="none" opacity={0.7} strokeLinecap="round" />;
          })}
        </G>
      );
      break;
    }
    case 'omelette': {
      const top: Pt[] = Array.from({ length: 12 }, (_, i) => [(i / 11) * (w - 6) + 3, 3 + r() * 4]);
      const bottom: Pt[] = Array.from({ length: 12 }, (_, i) => [w - 3 - (i / 11) * (w - 6), h - 3 - r() * 3]);
      const d = curve([...top, ...bottom]);
      body = (
        <G>
          <Path d={d} fill="#6A4A10" opacity={0.2} transform="translate(1,1.5)" />
          <Path d={d} fill={`url(#${g('v')})`} />
          {Array.from({ length: Math.floor(w / 10) }, (_, i) => (
            <Path key={i} d={blob(r, 8 + r() * (w - 16), 6 + r() * (h - 12), 2 + r() * 4, 1 + r() * 2, 7, 0.3)} fill={i % 3 ? '#C98A2E' : '#FFF3B0'} opacity={i % 3 ? 0.35 : 0.6} />
          ))}
        </G>
      );
      break;
    }
  }
  return (
    <Svg width={w} height={h}>
      {grad}
      {body}
    </Svg>
  );
});

export const Cheese = memo(({ w, h, color, melt }: P & { color: string; melt?: boolean }) => {
  const g = useG();
  const r = rng(hash(color) + (melt ? 5 : 0));
  const pale = parseInt(color.slice(1, 3), 16) > 240 && parseInt(color.slice(3, 5), 16) > 220;
  const edge = shade(color, pale ? -0.16 : -0.14);
  let d = `M1 2 H${w - 1} V6`;
  if (melt) {
    // melted: soft rounded drips of varying length
    let x = w - 1;
    while (x > 6) {
      const dw = 7 + r() * 10;
      const len = 6 + r() * (h - 7);
      d += ` L${f(x)} 6 C${f(x)} ${f(len)} ${f(x - dw)} ${f(len)} ${f(x - dw)} 6`;
      x -= dw + 3 + r() * 9;
    }
    d += ` L1 6Z`;
  } else {
    // square slices: the corners hang down over the filling
    const n = Math.ceil(w / 46);
    const sw = w / n;
    for (let i = n - 1; i >= 0; i--) {
      const x = i * sw;
      const tip = x + sw * (0.35 + r() * 0.3);
      d += ` L${f(x + sw)} 6 Q${f(x + sw * 0.8)} ${f(h * 0.6)} ${f(tip)} ${f(h - 1)} Q${f(x + sw * 0.25)} ${f(h * 0.55)} ${f(x)} 6`;
    }
    d += ` L1 6Z`;
  }
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={g('c')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(color, 0.1)} />
          <Stop offset="0.5" stopColor={color} />
          <Stop offset="1" stopColor={shade(color, -0.12)} />
        </LinearGradient>
      </Defs>
      <Path d={d} fill="#3A2408" opacity={0.18} transform="translate(0.8,1.4)" />
      <Path d={d} fill={`url(#${g('c')})`} stroke={edge} strokeWidth={0.8} strokeLinejoin="round" />
      <Path d={`M6 3.4 H${w - 10}`} stroke="#FFFFFF" strokeWidth={1.1} opacity={0.55} strokeLinecap="round" />
    </Svg>
  );
});

export const Veggie = memo(({ w, h, id }: P & { id: string }) => {
  const g = useG();
  const r = rng(hash(id));
  const col = ING[id]?.color ?? '#7BC043';
  let defs: React.ReactNode = null;
  let body: React.ReactNode = null;
  const gloss = (cx: number, cy: number, rx: number) => <Ellipse cx={f(cx - rx * 0.35)} cy={f(cy - h * 0.22)} rx={f(rx * 0.35)} ry={1} fill="#FFFFFF" opacity={0.55} />;
  switch (id) {
    case 'lettuce': {
      // shredded leaves: ruffled edges, pale crunchy ribs, three greens
      const tones = [
        ['#EEF8D2', '#A6D46A', '#5E9C2E'],
        ['#E2F2BE', '#8CC451', '#4F8A26'],
        ['#F4FBE2', '#BFE38A', '#7DB143'],
      ];
      defs = tones.map((t, i) => (
        <RadialGradient key={i} id={g(`l${i}`)} cx="50%" cy="40%" rx="60%" ry="70%">
          <Stop offset="0" stopColor={t[0]} />
          <Stop offset="0.55" stopColor={t[1]} />
          <Stop offset="1" stopColor={t[2]} />
        </RadialGradient>
      ));
      const n = Math.ceil(w / 15) + 2;
      body = Array.from({ length: n }, (_, i) => {
        const cx = (i / (n - 1)) * w + (r() - 0.5) * 8;
        const cy = h * 0.55 + (r() - 0.5) * 4;
        const rx = 11 + r() * 9;
        return (
          <G key={i}>
            <Path d={blob(r, cx, cy, rx, h * 0.5, 16, 0.3)} fill={`url(#${g(`l${i % 3}`)})`} stroke="#3F7A1E" strokeWidth={0.5} strokeOpacity={0.4} />
            <Path d={`M${f(cx - rx * 0.7)} ${f(cy + 1)} Q${f(cx)} ${f(cy - 3 + r() * 3)} ${f(cx + rx * 0.7)} ${f(cy)}`} stroke="#F6FCE8" strokeWidth={1.1} fill="none" opacity={0.85} strokeLinecap="round" />
          </G>
        );
      });
      break;
    }
    case 'tomato':
    case 'cucumber':
    case 'onion': {
      // side-on slices, as they sit in a real sub: long flat slabs, overlapping
      const tom = id === 'tomato';
      const cuc = id === 'cucumber';
      const stops: [string, string][] = tom
        ? [['0', '#F2775A'], ['0.45', '#E0442E'], ['1', '#A81E14']]
        : cuc
          ? [['0', '#EEF5CC'], ['0.3', '#C9E29A'], ['0.62', '#7FB04E'], ['1', '#2C5E22']]
          : [['0', '#FFFFFF'], ['0.6', '#F1E6EE'], ['1', '#D7B7CB']];
      defs = (
        <>
          <LinearGradient id={g('v')} x1="0" y1="0" x2="0" y2="1">
            {stops.map(([o, c]) => (
              <Stop key={o} offset={o} stopColor={c} />
            ))}
          </LinearGradient>
          <LinearGradient id={g('e')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={tom ? '#7A1208' : cuc ? '#1E4A16' : '#8E3A6E'} stopOpacity={0.7} />
            <Stop offset="0.12" stopColor="#000" stopOpacity={0} />
            <Stop offset="0.88" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor={tom ? '#7A1208' : cuc ? '#1E4A16' : '#8E3A6E'} stopOpacity={0.7} />
          </LinearGradient>
        </>
      );
      const rows = id === 'onion' ? 2 : 1;
      const pieces: React.ReactNode[] = [];
      for (let row = 0; row < rows; row++) {
        let x = -10 + r() * 14 + row * 18;
        let i = 0;
        while (x < w + 8) {
          const rx = tom ? 26 + r() * 16 : cuc ? 22 + r() * 14 : 20 + r() * 16;
          const ry = id === 'onion' ? 2.6 + r() * 1.2 : h / 2 - 1 - r() * 1.5;
          const cx = x + rx;
          const cy = id === 'onion' ? 4 + row * 6 + r() * 2 : h / 2 + (r() - 0.5) * 2;
          const d = blob(r, cx, cy, rx, ry, 12, 0.05);
          pieces.push(
            <G key={`${row}-${i++}`}>
              <Path d={d} fill="#1A0A04" opacity={0.22} transform="translate(0.8,1.3)" />
              <Path d={d} fill={`url(#${g('v')})`} stroke={id === 'onion' ? '#B0668F' : 'none'} strokeWidth={0.6} />
              <Path d={d} fill={`url(#${g('e')})`} />
              {tom &&
                Array.from({ length: 3 }, (_, k) => (
                  <Ellipse key={k} cx={f(cx - rx * 0.5 + k * rx * 0.5 + (r() - 0.5) * 6)} cy={f(cy + 0.5)} rx={f(2.5 + r() * 2.5)} ry={f(ry * 0.26)} fill="#F59A5E" opacity={0.45} />
                ))}
              {cuc &&
                Array.from({ length: 4 }, (_, k) => (
                  <Ellipse key={k} cx={f(cx - rx * 0.6 + k * rx * 0.4)} cy={f(cy - ry * 0.35)} rx={1.1} ry={0.6} fill="#FBFDEB" opacity={0.9} />
                ))}
              <Path d={`M${f(cx - rx * 0.75)} ${f(cy - ry * 0.62)} Q${f(cx)} ${f(cy - ry * 0.85)} ${f(cx + rx * 0.7)} ${f(cy - ry * 0.6)}`} stroke="#FFFFFF" strokeWidth={0.9} fill="none" opacity={tom ? 0.5 : 0.35} strokeLinecap="round" />
            </G>,
          );
          x += rx * 2 - 6 - r() * 10;
        }
      }
      body = pieces;
      break;
    }
    case 'pepper': {
      const n = Math.floor(w / 16);
      body = Array.from({ length: n }, (_, i) => {
        const x = (i / n) * w - 10 + r() * 10;
        const len = 26 + r() * 22;
        const y = 4 + r() * (h - 8);
        const bend = (r() - 0.5) * 9;
        const d = `M${f(x)} ${f(y)} Q${f(x + len / 2)} ${f(y + bend)} ${f(x + len)} ${f(y + (r() - 0.5) * 4)}`;
        return (
          <G key={i} transform={`rotate(${Math.round((r() - 0.5) * 16)} ${f(x + len / 2)} ${f(y)})`}>
            <Path d={d} stroke="#0E3A12" strokeWidth={5.5} fill="none" strokeLinecap="round" opacity={0.35} transform="translate(0.8,1.2)" />
            <Path d={d} stroke="#1F7A2E" strokeWidth={4.6} fill="none" strokeLinecap="round" />
            <Path d={d} stroke="#9BD68A" strokeWidth={1.4} fill="none" strokeLinecap="round" transform="translate(0,1.4)" opacity={0.7} />
            <Path d={d} stroke="#FFFFFF" strokeWidth={0.8} fill="none" strokeLinecap="round" transform="translate(0,-1)" opacity={0.55} />
          </G>
        );
      });
      break;
    }
    case 'pickles': {
      // crinkle-cut slices
      defs = (
        <RadialGradient id={g('m')} cx="50%" cy="45%" rx="55%" ry="60%">
          <Stop offset="0" stopColor="#D4DC8C" />
          <Stop offset="0.6" stopColor="#97AA3E" />
          <Stop offset="1" stopColor="#5B6E1E" />
        </RadialGradient>
      );
      const n = Math.floor(w / 30) + 1;
      body = Array.from({ length: n }, (_, i) => {
        const cx = (i / Math.max(1, n - 1)) * (w - 32) + 16 + (r() - 0.5) * 10;
        const cy = h / 2 + (r() - 0.5) * 2;
        const rx = 13 + r() * 4;
        const ry = h / 2 - 0.5;
        const pts: Pt[] = Array.from({ length: 22 }, (_, k) => {
          const a = (k / 22) * Math.PI * 2;
          const q = k % 2 ? 1 : 0.9;
          return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q];
        });
        return (
          <G key={i}>
            <Ellipse cx={f(cx + 1)} cy={f(cy + 1.2)} rx={rx} ry={ry} fill="#1E2806" opacity={0.25} />
            <Path d={curve(pts)} fill={`url(#${g('m')})`} />
            <Ellipse cx={f(cx)} cy={f(cy)} rx={8} ry={f(ry * 0.5)} fill="#E0E49E" opacity={0.55} />
            {[-5, -2, 2, 5].map((k) => (
              <Ellipse key={k} cx={f(cx + k)} cy={f(cy + (k > 0 ? 0.8 : -0.8))} rx={1} ry={0.6} fill="#F2EFC4" />
            ))}
            {gloss(cx, cy, rx)}
          </G>
        );
      });
      break;
    }
    case 'olives': {
      defs = (
        <RadialGradient id={g('m')} cx="40%" cy="35%" rx="60%" ry="65%">
          <Stop offset="0" stopColor="#5A4A42" />
          <Stop offset="1" stopColor="#141010" />
        </RadialGradient>
      );
      const n = Math.floor(w / 16);
      body = Array.from({ length: n }, (_, i) => {
        const cx = (i / n) * w + 9 + r() * 5;
        const cy = h / 2 + (r() - 0.5) * 2;
        const rx = 8.5;
        const ry = h / 2 - 1;
        return (
          <G key={i}>
            <Path d={ell(cx + 0.8, cy + 1.2, rx, ry)} fill="#000" opacity={0.25} />
            <Path d={`${ell(cx, cy, rx, ry)} ${ell(cx, cy, 3.4, ry * 0.42)}`} fill={`url(#${g('m')})`} fillRule="evenodd" />
            <Path d={ell(cx, cy, 3.4, ry * 0.42)} fill="none" stroke="#6E5B50" strokeWidth={0.6} />
            <Path d={`M${f(cx - rx * 0.7)} ${f(cy - ry * 0.4)} Q${f(cx - rx * 0.2)} ${f(cy - ry * 0.95)} ${f(cx + rx * 0.3)} ${f(cy - ry * 0.75)}`} stroke="#FFFFFF" strokeWidth={1.1} fill="none" opacity={0.5} strokeLinecap="round" />
          </G>
        );
      });
      break;
    }
    case 'jalapeno': {
      const n = Math.floor(w / 17);
      body = Array.from({ length: n }, (_, i) => {
        const cx = (i / n) * w + 9 + r() * 6;
        const cy = h / 2 + (r() - 0.5) * 2;
        const rx = 9.5;
        const ry = h / 2 - 1;
        return (
          <G key={i}>
            <Ellipse cx={f(cx + 0.8)} cy={f(cy + 1.2)} rx={rx} ry={ry} fill="#0E2A08" opacity={0.25} />
            <Ellipse cx={f(cx)} cy={f(cy)} rx={rx} ry={ry} fill="#2D7A23" />
            <Ellipse cx={f(cx)} cy={f(cy)} rx={rx - 1.6} ry={ry - 1.1} fill="#A8D27C" />
            <Ellipse cx={f(cx)} cy={f(cy)} rx={rx - 3.4} ry={ry - 2.4} fill="#6FA94A" />
            {[-2.4, 0, 2.4].map((k) => (
              <Ellipse key={k} cx={f(cx + k)} cy={f(cy + (k ? 0.6 : -0.6))} rx={1.2} ry={0.8} fill="#F4EDC4" />
            ))}
            {gloss(cx, cy, rx)}
          </G>
        );
      });
      break;
    }
    case 'corn': {
      defs = (
        <RadialGradient id={g('m')} cx="40%" cy="35%" rx="60%" ry="65%">
          <Stop offset="0" stopColor="#FFF4B0" />
          <Stop offset="0.6" stopColor="#F6CB2E" />
          <Stop offset="1" stopColor="#C98F0A" />
        </RadialGradient>
      );
      const n = Math.floor(w / 5);
      body = Array.from({ length: n }, (_, i) => {
        const cx = r() * (w - 8) + 4;
        const cy = 3.5 + r() * (h - 7);
        return (
          <G key={i}>
            <Path d={blob(r, cx + 0.6, cy + 0.8, 3.2, 2.8, 6, 0.12)} fill="#5A3D00" opacity={0.25} />
            <Path d={blob(r, cx, cy, 3.2, 2.8, 6, 0.12)} fill={`url(#${g('m')})`} />
            <Circle cx={f(cx - 1)} cy={f(cy - 1)} r={0.7} fill="#FFFFFF" opacity={0.7} />
          </G>
        );
      });
      break;
    }
    default:
      body = <Rect x={0} y={2} width={w} height={h - 4} rx={(h - 4) / 2} fill={col} />;
  }
  return (
    <Svg width={w} height={h}>
      {defs && <Defs>{defs}</Defs>}
      {body}
    </Svg>
  );
});

export const Sauce = memo(({ w, h, id }: P & { id: string }) => {
  const r = rng(hash(id) + 7);
  const col = ING[id]?.color ?? '#fff';
  const light = parseInt(col.slice(1, 3), 16) > 220 && parseInt(col.slice(3, 5), 16) > 220;
  const mid = h / 2 - 1;
  let d = `M6 ${mid}`;
  const peaks: Pt[] = [];
  for (let x = 6, k = 0; x < w - 14; k++) {
    const step = 12 + r() * 8;
    const amp = (mid - 1.5) * (0.6 + r() * 0.4) * (k % 2 ? 1 : -1);
    d += ` Q${f(x + step / 2)} ${f(mid + amp * 2)} ${f(x + step)} ${f(mid)}`;
    if (amp > 0) peaks.push([x + step / 2, mid + amp]);
    x += step;
  }
  return (
    <Svg width={w} height={h}>
      <Path d={d} stroke={light ? '#BBA97C' : shade(col, -0.22)} strokeWidth={6.5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.55} transform="translate(0,1.2)" />
      <Path d={d} stroke={col} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {peaks
        .filter((_, i) => i % 3 === 1)
        .map(([x, y], i) => (
          <G key={i}>
            <Ellipse cx={f(x)} cy={f(Math.min(h - 2.6, y + 2.6))} rx={2.2} ry={2.4} fill={col} stroke={light ? '#CFC19A' : 'none'} strokeWidth={0.5} />
          </G>
        ))}
      <Path d={d} stroke="#FFFFFF" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={light ? 0.9 : 0.45} transform="translate(-0.6,-1.3)" />
    </Svg>
  );
});

export const Bowl = memo(({ w, h }: P) => {
  const g = useG();
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={g('b')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#E8F1F5" stopOpacity={0.5} />
        </LinearGradient>
        <LinearGradient id={g('e')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#9FB4BF" stopOpacity={0.5} />
          <Stop offset="0.15" stopColor="#9FB4BF" stopOpacity={0} />
          <Stop offset="0.85" stopColor="#9FB4BF" stopOpacity={0} />
          <Stop offset="1" stopColor="#9FB4BF" stopOpacity={0.5} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={w / 2} cy={h - 4} rx={w * 0.22} ry={3.5} fill="#C7D3DA" opacity={0.8} />
      <Path d={`M3 6 Q${w * 0.04} ${h - 8} ${w / 2} ${h - 7} Q${w * 0.96} ${h - 8} ${w - 3} 6 Q${w / 2} 22 3 6Z`} fill={`url(#${g('b')})`} />
      <Path d={`M3 6 Q${w * 0.04} ${h - 8} ${w / 2} ${h - 7} Q${w * 0.96} ${h - 8} ${w - 3} 6 Q${w / 2} 22 3 6Z`} fill={`url(#${g('e')})`} />
      <Path d={`M3 6 Q${w / 2} 22 ${w - 3} 6`} stroke="#F4F8FA" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Path d={`M3 6 Q${w / 2} 22 ${w - 3} 6`} stroke="#AFC2CC" strokeWidth={1} fill="none" transform="translate(0,2)" opacity={0.7} />
      <Path d={`M${w * 0.1} ${h * 0.3} Q${w * 0.16} ${h * 0.68} ${w * 0.34} ${h * 0.8}`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.75} />
      <Path d={`M${w * 0.86} ${h * 0.34} Q${w * 0.84} ${h * 0.5} ${w * 0.78} ${h * 0.62}`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.5} />
    </Svg>
  );
});

/** Wooden serving board the food sits on. */
export const Board = memo(({ w, h }: P) => {
  const g = useG();
  const r = rng(77);
  const top = 12;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={g('t')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#B98247" />
          <Stop offset="0.5" stopColor="#D2A06A" />
          <Stop offset="1" stopColor="#B07A40" />
        </LinearGradient>
        <LinearGradient id={g('f')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#9A6532" />
          <Stop offset="1" stopColor="#6E4420" />
        </LinearGradient>
      </Defs>
      <Rect x={2} y={top - 2} width={w - 4} height={h - top} rx={8} fill={`url(#${g('f')})`} />
      <Rect x={0} y={0} width={w} height={top + 2} rx={7} fill={`url(#${g('t')})`} />
      {Array.from({ length: 5 }, (_, i) => {
        const y = 2.5 + i * 2.2 + r();
        return <Path key={i} d={`M${f(8 + r() * 20)} ${f(y)} Q${f(w * 0.3)} ${f(y - 1 + r() * 2)} ${f(w * 0.55)} ${f(y)} T${f(w - 8 - r() * 20)} ${f(y)}`} stroke="#8E5A28" strokeWidth={0.7} fill="none" opacity={0.45} />;
      })}
      {Array.from({ length: 3 }, (_, i) => (
        <Path key={i} d={`M10 ${f(top + 3 + i * 3.5)} H${w - 10}`} stroke="#5A3618" strokeWidth={0.6} opacity={0.4} />
      ))}
      <Path d={`M8 1.2 H${w - 8}`} stroke="#EBC896" strokeWidth={1} opacity={0.8} strokeLinecap="round" />
    </Svg>
  );
});

Photo.displayName = 'Photo';
BreadBottom.displayName = 'BreadBottom';
BreadTop.displayName = 'BreadTop';
Protein.displayName = 'Protein';
Cheese.displayName = 'Cheese';
Veggie.displayName = 'Veggie';
Sauce.displayName = 'Sauce';
Bowl.displayName = 'Bowl';
Board.displayName = 'Board';
