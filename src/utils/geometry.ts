const f = (n: number) => Math.round(n * 100) / 100;

type Pt = [number, number];

const polyline = (pts: Pt[]): string =>
  pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${f(x)} ${f(y)}`).join(' ') + ' Z';

/** Regular polygon inscribed in a 100x100 box. */
export function polygonPath(sides: number, rotation = -90): string {
  const pts: Pt[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rotation + (360 / sides) * i) * Math.PI) / 180;
    pts.push([50 + 50 * Math.cos(a), 50 + 50 * Math.sin(a)]);
  }
  return polyline(pts);
}

/** Star with `points` tips; `inner` is the inner/outer radius ratio. */
export function starPath(points: number, inner: number): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 50 : 50 * inner;
    const a = (-90 + (180 / points) * i) * (Math.PI / 180);
    pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
  }
  return polyline(pts);
}

/** Clockwise circle sub-path. */
export function circlePath(cx: number, cy: number, r: number): string {
  return `M ${f(cx - r)} ${f(cy)} A ${f(r)} ${f(r)} 0 1 1 ${f(cx + r)} ${f(cy)} A ${f(r)} ${f(r)} 0 1 1 ${f(cx - r)} ${f(cy)} Z`;
}

/** Sun: a disc surrounded by eight triangular rays. */
export function sunPath(): string {
  const parts: string[] = [circlePath(50, 50, 20)];
  for (let i = 0; i < 8; i++) {
    const a = (i * 45 * Math.PI) / 180;
    const w = (9 * Math.PI) / 180;
    const p = (r: number, off: number): Pt => [50 + r * Math.cos(a + off), 50 + r * Math.sin(a + off)];
    const b1 = p(28, -w);
    const b2 = p(28, w);
    const tip = p(49, 0);
    parts.push(`M ${f(b1[0])} ${f(b1[1])} L ${f(tip[0])} ${f(tip[1])} L ${f(b2[0])} ${f(b2[1])} Z`);
  }
  return parts.join(' ');
}

/** Flower: five petals around a centre (all clockwise so they union). */
export function flowerPath(): string {
  const parts: string[] = [];
  for (let i = 0; i < 5; i++) {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    parts.push(circlePath(50 + 29 * Math.cos(a), 50 + 29 * Math.sin(a), 20));
  }
  parts.push(circlePath(50, 50, 15));
  return parts.join(' ');
}

/** Open Archimedean spiral. */
export function spiralPath(): string {
  const turns = 3.2;
  const steps = 140;
  const maxTheta = turns * Math.PI * 2;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * maxTheta;
    const r = (theta / maxTheta) * 48;
    const x = 50 + r * Math.cos(theta - Math.PI / 2);
    const y = 50 + r * Math.sin(theta - Math.PI / 2);
    pts.push(`${i === 0 ? 'M' : 'L'} ${f(x)} ${f(y)}`);
  }
  return pts.join(' ');
}
