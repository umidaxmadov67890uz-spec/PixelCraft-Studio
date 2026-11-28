import { Path, Point, util, type Canvas, type FabricObject } from 'fabric';
import { meta } from './objectMeta';
import { uid } from '../utils/helpers';

interface Pt {
  x: number;
  y: number;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function lineSample(a: Pt, b: Pt, step: number, out: Pt[]) {
  const n = Math.max(1, Math.ceil(dist(a, b) / step));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
}

function quadSample(p0: Pt, c: Pt, p1: Pt, step: number, out: Pt[]) {
  const n = Math.max(1, Math.ceil((dist(p0, c) + dist(c, p1)) / step));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push({
      x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
      y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
    });
  }
}

function dedupe(points: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || dist(last, p) > 0.01) out.push(p);
  }
  return out;
}

/** Re-samples a stroke along the same quadratic smoothing Fabric's PencilBrush uses. */
function smoothDense(points: Pt[], step: number): Pt[] {
  const pts = dedupe(points);
  if (pts.length < 2) return pts;
  const out: Pt[] = [pts[0]];
  if (pts.length === 2) {
    lineSample(pts[0], pts[1], step, out);
    return out;
  }
  lineSample(pts[0], mid(pts[0], pts[1]), step, out);
  for (let i = 1; i < pts.length - 1; i++) {
    quadSample(mid(pts[i - 1], pts[i]), pts[i], mid(pts[i], pts[i + 1]), step, out);
  }
  lineSample(mid(pts[pts.length - 2], pts[pts.length - 1]), pts[pts.length - 1], step, out);
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function isErasable(o: FabricObject): o is Path {
  const m = meta(o);
  return m.pcKind === 'stroke' && o instanceof Path && !m.pcLocked && o.visible !== false && !!m.pcPoints?.length;
}

/**
 * Vector eraser: removes the part of every freehand stroke that lies within
 * `radius` of the segment a→b, splitting strokes into the remaining pieces.
 * Shapes, text and images are never touched.
 * Returns true if anything changed.
 */
export function eraseAlong(canvas: Canvas, a: Pt, b: Pt, radius: number): boolean {
  let changed = false;
  const strokes = canvas.getObjects().filter(isErasable);

  for (const obj of strokes) {
    const w = obj.strokeWidth ?? 1;
    const reach = radius + w / 2;
    const bb = obj.getBoundingRect();
    if (
      Math.max(a.x, b.x) + reach < bb.left ||
      Math.min(a.x, b.x) - reach > bb.left + bb.width ||
      Math.max(a.y, b.y) + reach < bb.top ||
      Math.min(a.y, b.y) - reach > bb.top + bb.height
    ) {
      continue;
    }

    const raw = meta(obj).pcPoints ?? [];
    const po = obj.pathOffset;
    const m = obj.calcTransformMatrix();
    const world: Pt[] = raw.map(([x, y]) => {
      const p = util.transformPoint(new Point(x - po.x, y - po.y), m);
      return { x: p.x, y: p.y };
    });

    const dense = smoothDense(world, 2);
    if (dense.length === 0) continue;

    const keep = dense.map((p) => distToSegment(p, a, b) > reach);
    if (keep.every(Boolean)) continue;

    // Collect surviving runs.
    const runs: Pt[][] = [];
    let cur: Pt[] = [];
    dense.forEach((p, i) => {
      if (keep[i]) {
        cur.push(p);
      } else if (cur.length) {
        runs.push(cur);
        cur = [];
      }
    });
    if (cur.length) runs.push(cur);

    const pieces: FabricObject[] = [];
    for (const run of runs) {
      if (run.length < 2) continue;
      const d = run.map((p, i) => `${i === 0 ? 'M' : 'L'} ${r2(p.x)} ${r2(p.y)}`).join(' ');
      const piece = new Path(d, {
        fill: null,
        stroke: obj.stroke,
        strokeWidth: obj.strokeWidth,
        strokeLineCap: obj.strokeLineCap,
        strokeLineJoin: obj.strokeLineJoin,
        strokeDashArray: obj.strokeDashArray,
        strokeUniform: true,
        opacity: obj.opacity,
      });
      const pm = meta(piece);
      pm.pcKind = 'stroke';
      pm.pcName = meta(obj).pcName ?? 'Drawing';
      pm.pcId = uid();
      pm.pcPoints = run.map((p) => [r2(p.x), r2(p.y)]);
      pieces.push(piece);
    }

    const index = canvas.getObjects().indexOf(obj);
    canvas.remove(obj);
    if (pieces.length) canvas.insertAt(Math.max(0, index), ...pieces);
    changed = true;
  }

  return changed;
}
