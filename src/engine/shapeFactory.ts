import { Circle, Ellipse, Line, Path, Rect, Triangle, type FabricObject } from 'fabric';
import type { Defaults, ShapeDef } from '../types';
import { meta } from './objectMeta';

const BIG = 220;

/** Builds a Fabric object for a library shape (placed at 0,0 — caller positions it). */
export function createShape(def: ShapeDef, d: Defaults): FabricObject {
  const base = {
    fill: d.fill,
    stroke: d.stroke,
    strokeWidth: d.strokeWidth,
    strokeUniform: true,
    strokeLineJoin: 'round' as const,
    strokeLineCap: 'round' as const,
  };

  let obj: FabricObject;
  switch (def.kind) {
    case 'rect':
      obj = new Rect({ ...base, width: 260, height: 170 });
      break;
    case 'rounded':
      obj = new Rect({ ...base, width: 260, height: 170, rx: 28, ry: 28 });
      break;
    case 'square':
      obj = new Rect({ ...base, width: 200, height: 200 });
      break;
    case 'circle':
      obj = new Circle({ ...base, radius: 100 });
      break;
    case 'ellipse':
      obj = new Ellipse({ ...base, rx: 130, ry: 85 });
      break;
    case 'triangle':
      obj = new Triangle({ ...base, width: 220, height: 190 });
      break;
    case 'line':
      obj = new Line([0, 0, 300, 0], {
        stroke: d.stroke,
        strokeWidth: 6,
        strokeUniform: true,
        strokeLineCap: 'round',
      });
      break;
    default: {
      const p = new Path(def.path, {
        ...base,
        fill: def.outline ? null : d.fill,
        strokeWidth: def.outline ? 6 : d.strokeWidth,
      });
      const s = BIG / Math.max(p.width, p.height, 1);
      p.set({ scaleX: s, scaleY: s });
      obj = p;
    }
  }

  const m = meta(obj);
  m.pcKind = def.kind === 'line' ? 'line' : 'shape';
  m.pcShape = def.id;
  m.pcName = def.name;
  return obj;
}
