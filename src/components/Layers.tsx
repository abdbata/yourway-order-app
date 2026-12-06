// Vector drawings for every ingredient layer (side view). Pure SVG = crisp on every
// screen density, tiny bundle, no image decoding.
import { memo } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ING } from '../data/ingredients';

const rng = (seed: number) => {
  let x = seed % 233280;
  return () => (x = (x * 9301 + 49297) % 233280) / 233280;
};
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + 255 * amt)));
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}

export type ProteinStyle = { shape: 'chunks' | 'strips' | 'fold' | 'slabs' | 'scoop' | 'omelette'; color: string; accent: string };

export function proteinStyle(itemId: string): ProteinStyle | null {
  const id = itemId.replace(/^(sw|sl|ts)-/, '');
  if (id.includes('veg')) return null;
  if (id.includes('bbq')) return { shape: 'chunks', color: '#8B3A1A', accent: '#4A1A0A' };
  if (id.includes('spicy') || id.includes('zinger')) return { shape: 'chunks', color: '#D9792B', accent: '#9C3A12' };
  if (id.includes('chicken') || id.includes('grand')) return { shape: 'chunks', color: '#E0A55A', accent: '#8F5A23' };
  if (id.includes('steak') || id.includes('beef')) return { shape: 'strips', color: '#6E3B24', accent: '#3D1E10' };
  if (id.includes('tuna')) return { shape: 'scoop', color: '#E9D8B4', accent: '#BFA77B' };
  if (id.includes('halloumi')) return { shape: 'slabs', color: '#FBF5E6', accent: '#A8692C' };
  if (id.includes('omelette')) return { shape: 'omelette', color: '#F7CF45', accent: '#E0A42A' };
  if (id.includes('italian') || id.includes('mix')) return { shape: 'fold', color: '#C9474B', accent: '#8E2A2E' };
  return { shape: 'fold', color: '#F1B9A8', accent: '#D98C78' }; // turkey & co
}

type P = { w: number; h: number };

export const BreadBottom = memo(({ w, h, color, toasted, grain }: P & { color: string; toasted: boolean; grain: string }) => {
  const c = toasted ? shade(color, -0.12) : color;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id="bb" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(c, 0.08)} />
          <Stop offset="1" stopColor={shade(c, -0.22)} />
        </LinearGradient>
      </Defs>
      <Path d={`M6 2 H${w - 6} Q${w} 2 ${w} 10 V${h - 14} Q${w} ${h} ${w - 20} ${h} H20 Q0 ${h} 0 ${h - 14} V10 Q0 2 6 2Z`} fill="url(#bb)" />
      <Rect x={4} y={1} width={w - 8} height={6} rx={3} fill="#FCE9C4" />
      <Specks w={w} h={h} grain={grain} seed={11} />
    </Svg>
  );
});

export const BreadTop = memo(({ w, h, color, toasted, grain }: P & { color: string; toasted: boolean; grain: string }) => {
  const c = toasted ? shade(color, -0.14) : color;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id="bt" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(c, 0.12)} />
          <Stop offset="1" stopColor={shade(c, -0.18)} />
        </LinearGradient>
      </Defs>
      <Path
        d={`M0 ${h - 8} C0 ${h * 0.25} ${w * 0.08} 3 ${w * 0.24} 3 H${w * 0.76} C${w * 0.92} 3 ${w} ${h * 0.25} ${w} ${h - 8} Q${w} ${h} ${w - 8} ${h} H8 Q0 ${h} 0 ${h - 8}Z`}
        fill="url(#bt)"
      />
      <Ellipse cx={w * 0.42} cy={h * 0.28} rx={w * 0.26} ry={h * 0.1} fill="#FFFFFF" opacity={0.22} />
      {[0.3, 0.5, 0.7].map((x) => (
        <Path key={x} d={`M${w * x - 14} ${h * 0.55} Q${w * x} ${h * 0.32} ${w * x + 14} ${h * 0.5}`} stroke={shade(c, 0.18)} strokeWidth={3} fill="none" strokeLinecap="round" />
      ))}
      {toasted && (
        <G opacity={0.32}>
          {[0.18, 0.36, 0.54, 0.72].map((x) => (
            <Path key={x} d={`M${w * x} ${h * 0.2} L${w * x + 26} ${h * 0.85}`} stroke="#3B1A06" strokeWidth={5} strokeLinecap="round" />
          ))}
        </G>
      )}
      <Rect x={6} y={h - 6} width={w - 12} height={5} rx={2.5} fill="#FCE9C4" />
      <Specks w={w} h={h * 0.8} grain={grain} seed={29} />
    </Svg>
  );
});

const Specks = ({ w, h, grain, seed }: P & { grain: string; seed: number }) => {
  if (grain !== 'multigrain' && grain !== 'oregano') return null;
  const r = rng(seed);
  const n = Math.floor(w / 9);
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Ellipse
          key={i}
          cx={10 + r() * (w - 20)}
          cy={h * 0.25 + r() * h * 0.5}
          rx={grain === 'multigrain' ? 2.6 : 1.6}
          ry={grain === 'multigrain' ? 1.4 : 1.6}
          fill={grain === 'multigrain' ? '#F3DDB0' : i % 3 ? '#4C7A2B' : '#FFF4D6'}
          opacity={0.9}
        />
      ))}
    </G>
  );
};

export const Protein = memo(({ w, h, s, seed = 1 }: P & { s: ProteinStyle; seed?: number }) => {
  const r = rng(seed * 97);
  const n = Math.ceil(w / 34);
  let body: React.ReactNode;
  switch (s.shape) {
    case 'chunks':
      body = Array.from({ length: n + 2 }, (_, i) => {
        const x = (i / n) * w - 10 + r() * 8;
        const cw = 34 + r() * 14;
        return (
          <G key={i}>
            <Rect x={x} y={2 + r() * 4} width={cw} height={h - 6 - r() * 4} rx={9} fill={i % 2 ? s.color : shade(s.color, -0.05)} />
            <Path d={`M${x + 8} ${h * 0.35} h${cw - 16}`} stroke={s.accent} strokeWidth={2} opacity={0.5} strokeLinecap="round" />
          </G>
        );
      });
      break;
    case 'strips':
      body = Array.from({ length: 5 }, (_, i) => (
        <Path
          key={i}
          d={`M4 ${5 + i * (h / 6)} Q${w * 0.25} ${i * (h / 6) - 2} ${w * 0.5} ${6 + i * (h / 6)} T${w - 4} ${4 + i * (h / 6)}`}
          stroke={i % 2 ? s.color : s.accent}
          strokeWidth={h / 4}
          strokeLinecap="round"
          fill="none"
        />
      ));
      break;
    case 'fold':
      body = Array.from({ length: n }, (_, i) => {
        const x = (i / n) * w;
        return (
          <Path
            key={i}
            d={`M${x - 4} ${h - 3} Q${x + 4} 0 ${x + w / n / 2} 4 Q${x + w / n + 8} 2 ${x + w / n + 6} ${h - 3}Z`}
            fill={i % 2 ? s.color : shade(s.color, 0.06)}
            stroke={s.accent}
            strokeWidth={1.5}
          />
        );
      });
      break;
    case 'slabs':
      body = Array.from({ length: n - 1 }, (_, i) => {
        const x = (i / (n - 1)) * w + 2;
        const sw = w / (n - 1) - 4;
        return (
          <G key={i}>
            <Rect x={x} y={3} width={sw} height={h - 5} rx={4} fill={s.color} stroke="#E8DCC0" />
            <Path d={`M${x + 6} ${h * 0.35} h${sw - 12} M${x + 6} ${h * 0.65} h${sw - 12}`} stroke={s.accent} strokeWidth={3} opacity={0.7} />
          </G>
        );
      });
      break;
    case 'scoop':
      body = Array.from({ length: n + 1 }, (_, i) => (
        <Ellipse key={i} cx={(i / n) * w} cy={h / 2 + 1} rx={24 + r() * 6} ry={h / 2 - 1} fill={i % 2 ? s.color : s.accent} />
      ));
      break;
    case 'omelette':
      body = (
        <G>
          <Rect x={2} y={3} width={w - 4} height={h - 5} rx={h / 2} fill={s.color} />
          {Array.from({ length: n }, (_, i) => (
            <Ellipse key={i} cx={10 + r() * (w - 20)} cy={h / 2} rx={6} ry={3} fill={s.accent} opacity={0.6} />
          ))}
        </G>
      );
      break;
  }
  return (
    <Svg width={w} height={h}>
      {body}
    </Svg>
  );
});

export const Cheese = memo(({ w, h, color }: P & { color: string }) => {
  const n = Math.ceil(w / 60);
  const d = Array.from({ length: n }, (_, i) => {
    const x = (i / n) * w + 8;
    return `M${x} 4 L${x + 22} ${h - 1} L${x + 44} 4Z`;
  }).join(' ');
  return (
    <Svg width={w} height={h}>
      <Rect x={2} y={1} width={w - 4} height={6} rx={3} fill={color} />
      <Path d={d} fill={color} stroke={shade(color, -0.12)} strokeWidth={1} strokeLinejoin="round" />
    </Svg>
  );
});

export const Veggie = memo(({ w, h, id }: P & { id: string }) => {
  const r = rng(hash(id));
  const col = ING[id]?.color ?? '#7BC043';
  let body: React.ReactNode = null;
  switch (id) {
    case 'lettuce': {
      const step = 14;
      let d = `M0 ${h - 3}`;
      for (let x = 0; x <= w; x += step) d += ` Q${x + step / 2} ${r() * 6} ${x + step} ${h * 0.45 + r() * 4}`;
      d += ` L${w} ${h} L0 ${h}Z`;
      body = (
        <G>
          <Path d={d} fill={col} />
          <Path d={`M6 ${h * 0.7} Q${w / 2} ${h * 0.45} ${w - 6} ${h * 0.7}`} stroke="#C8EE9C" strokeWidth={2} fill="none" />
        </G>
      );
      break;
    }
    case 'tomato':
    case 'cucumber': {
      const n = Math.floor(w / 40);
      body = Array.from({ length: n + 1 }, (_, i) => {
        const cx = (i / n) * (w - 30) + 15;
        return (
          <G key={i}>
            <Ellipse cx={cx} cy={h / 2} rx={22} ry={h / 2 - 0.5} fill={col} />
            <Ellipse cx={cx} cy={h / 2} rx={17} ry={h / 2 - 3} fill={id === 'tomato' ? '#F2604F' : '#CDEB9A'} />
            {id === 'tomato' && <Ellipse cx={cx} cy={h / 2} rx={8} ry={1.6} fill="#FFE08A" />}
          </G>
        );
      });
      break;
    }
    case 'onion':
    case 'pepper': {
      const n = Math.floor(w / 30);
      body = Array.from({ length: n }, (_, i) => {
        const x = (i / n) * w + 6 + r() * 6;
        return <Path key={i} d={`M${x} ${h - 2} A14 ${h - 4} 0 0 1 ${x + 28} ${h - 2}`} stroke={col} strokeWidth={id === 'onion' ? 3 : 4} fill="none" strokeLinecap="round" />;
      });
      break;
    }
    case 'pickles': {
      const n = Math.floor(w / 36);
      body = Array.from({ length: n + 1 }, (_, i) => (
        <Ellipse key={i} cx={(i / n) * (w - 24) + 12} cy={h / 2} rx={17} ry={h / 2 - 1} fill={col} stroke="#5E7424" strokeWidth={2} strokeDasharray="3 3" />
      ));
      break;
    }
    case 'olives':
    case 'jalapeno': {
      const n = Math.floor(w / 26);
      body = Array.from({ length: n }, (_, i) => {
        const cx = (i / n) * w + 12 + r() * 6;
        const cy = h / 2 + (r() - 0.5) * 3;
        return (
          <G key={i}>
            <Circle cx={cx} cy={cy} r={h / 2 - 0.5} fill={col} />
            <Circle cx={cx} cy={cy} r={id === 'olives' ? 2.4 : h / 2 - 3} fill={id === 'olives' ? '#5A4A40' : '#9FD27E'} />
            {id === 'jalapeno' && <Circle cx={cx} cy={cy} r={1.5} fill="#F6EB9C" />}
          </G>
        );
      });
      break;
    }
    case 'corn': {
      const n = Math.floor(w / 9);
      body = Array.from({ length: n }, (_, i) => (
        <Circle key={i} cx={(i / n) * w + 5} cy={h / 2 + (r() - 0.5) * (h - 6)} r={3.2} fill={col} stroke="#D9AE12" strokeWidth={0.8} />
      ));
      break;
    }
  }
  return (
    <Svg width={w} height={h}>
      {body}
    </Svg>
  );
});

export const Sauce = memo(({ w, h, id }: P & { id: string }) => {
  const col = ING[id]?.color ?? '#fff';
  const light = parseInt(col.slice(1, 3), 16) > 220;
  const amp = h / 2 - 3;
  let d = `M8 ${h / 2}`;
  for (let x = 8; x < w - 8; x += 22) d += ` Q${x + 11} ${h / 2 + (((x / 22) | 0) % 2 ? amp : -amp)} ${x + 22} ${h / 2}`;
  return (
    <Svg width={w} height={h}>
      {light && <Path d={d} stroke="#D6CAA8" strokeWidth={7} fill="none" strokeLinecap="round" />}
      <Path d={d} stroke={col} strokeWidth={5} fill="none" strokeLinecap="round" />
    </Svg>
  );
});

export const Bowl = memo(({ w, h }: P) => (
  <Svg width={w} height={h}>
    <Defs>
      <LinearGradient id="bowl" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.15} />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.55} />
      </LinearGradient>
    </Defs>
    <Path d={`M2 2 H${w - 2} Q${w - 10} ${h - 2} ${w / 2} ${h - 2} Q10 ${h - 2} 2 2Z`} fill="url(#bowl)" stroke="#C9D6DD" strokeWidth={3} />
    <Path d={`M${w * 0.12} ${h * 0.25} Q${w * 0.2} ${h * 0.7} ${w * 0.38} ${h * 0.82}`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} />
  </Svg>
));
