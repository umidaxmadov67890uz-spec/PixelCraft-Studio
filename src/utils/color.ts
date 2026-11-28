export interface RGBA {
  r: number; // 0..255
  g: number;
  b: number;
  a: number; // 0..1
}
export interface HSVA {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
  a: number;
}
export interface HSLA {
  h: number;
  s: number;
  l: number;
  a: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const NAMED: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  gray: '#808080',
  grey: '#808080',
};

export function parseColor(input: string | null | undefined): RGBA | null {
  if (!input) return null;
  let s = input.trim().toLowerCase();
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (NAMED[s]) s = NAMED[s];

  if (s.startsWith('#')) {
    let h = s.slice(1);
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    if (!/^[0-9a-f]+$/.test(h)) return null;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }

  const m = s.match(/^(rgba?|hsla?)\(([^)]+)\)$/);
  if (!m) return null;
  const parts = m[2]
    .replace(/\//g, ' ')
    .split(/[\s,]+/)
    .filter(Boolean);
  if (parts.length < 3) return null;
  const num = (v: string, scale = 1) => (v.endsWith('%') ? (parseFloat(v) / 100) * scale : parseFloat(v));
  const alpha = parts[3] !== undefined ? clamp(num(parts[3], 1), 0, 1) : 1;
  if (Number.isNaN(alpha)) return null;

  if (m[1].startsWith('rgb')) {
    const r = clamp(num(parts[0], 255), 0, 255);
    const g = clamp(num(parts[1], 255), 0, 255);
    const b = clamp(num(parts[2], 255), 0, 255);
    if ([r, g, b].some(Number.isNaN)) return null;
    return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a: alpha };
  }
  const h = parseFloat(parts[0]);
  const sat = num(parts[1], 1);
  const l = num(parts[2], 1);
  if ([h, sat, l].some(Number.isNaN)) return null;
  const rgb = hslToRgb({ h, s: clamp(sat > 1 ? sat / 100 : sat, 0, 1), l: clamp(l > 1 ? l / 100 : l, 0, 1), a: alpha });
  return rgb;
}

export function rgbToHsv({ r, g, b, a }: RGBA): HSVA {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max, a };
}

export function hsvToRgb({ h, s, v, a }: HSVA): RGBA {
  const c = v * s;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = v - c;
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255), a };
}

export function rgbToHsl({ r, g, b, a }: RGBA): HSLA {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l, a };
}

export function hslToRgb({ h, s, l, a }: HSLA): RGBA {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = l - c / 2;
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255), a };
}

const hex2 = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');

export function rgbToHex({ r, g, b }: RGBA): string {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}`.toUpperCase();
}

/** Serialises a colour: opaque → #RRGGBB, translucent → rgba(), fully clear → 'transparent'. */
export function formatColor(c: RGBA): string {
  if (c.a <= 0) return 'transparent';
  if (c.a >= 1) return rgbToHex(c);
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.round(c.a * 100) / 100})`;
}

export function isTransparent(color: string | null | undefined): boolean {
  const c = parseColor(color);
  return !c || c.a === 0;
}

/** Returns an opaque #RRGGBB (alpha dropped). Falls back to the given default. */
export function toHex(color: string | null | undefined, fallback = '#000000'): string {
  const c = parseColor(color);
  return c ? rgbToHex(c) : fallback;
}

/** Multiplies the alpha channel of a colour by `mul` (0..1). */
export function withAlpha(color: string, mul: number): string {
  const c = parseColor(color);
  if (!c) return color;
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.round(c.a * mul * 1000) / 1000})`;
}

export function colorsEqual(a: string, b: string): boolean {
  const ca = parseColor(a);
  const cb = parseColor(b);
  if (!ca || !cb) return a === b;
  return ca.r === cb.r && ca.g === cb.g && ca.b === cb.b && Math.abs(ca.a - cb.a) < 0.005;
}
