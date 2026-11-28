import { FabricImage, Group, Line, Path, Textbox, type FabricObject } from 'fabric';
import type { ObjectKind } from '../types';

/** Custom properties we attach to every Fabric object. */
export interface ObjMeta {
  pcId?: string;
  pcName?: string;
  pcKind?: ObjectKind;
  pcLocked?: boolean;
  /** Freehand strokes: sampled points in the path's own coordinate space. */
  pcPoints?: number[][];
  pcShape?: string;
}

export const meta = (o: FabricObject): ObjMeta => o as unknown as ObjMeta;

/** Extra properties that must survive toObject()/clone(). */
export const PROPS = ['pcId', 'pcName', 'pcKind', 'pcLocked', 'pcPoints', 'pcShape'];

export const KIND_LABEL: Record<ObjectKind, string> = {
  shape: 'Shape',
  text: 'Text',
  stroke: 'Drawing',
  line: 'Line',
  arrow: 'Arrow',
  image: 'Image',
  group: 'Group',
};

export function kindOf(o: FabricObject): ObjectKind {
  const k = meta(o).pcKind;
  if (k) return k;
  if (o instanceof Textbox) return 'text';
  if (o instanceof FabricImage) return 'image';
  if (o instanceof Group) return 'group';
  if (o instanceof Line) return 'line';
  if (o instanceof Path) return 'shape';
  return 'shape';
}

/** All non-group descendants (or the object itself). */
export function leaves(o: FabricObject): FabricObject[] {
  if (o instanceof Group) return o.getObjects().flatMap((c) => leaves(c));
  return [o];
}

export function applySelectionStyle(o: FabricObject, touch: boolean): void {
  o.set({
    cornerStyle: 'circle',
    cornerColor: '#FFFFFF',
    cornerStrokeColor: '#6366F1',
    borderColor: '#6366F1',
    transparentCorners: false,
    cornerSize: touch ? 14 : 11,
    touchCornerSize: 30,
    borderScaleFactor: 1.5,
    borderOpacityWhenMoving: 1,
    padding: 0,
  });
}

export function applyLock(o: FabricObject): void {
  const locked = !!meta(o).pcLocked;
  o.set({
    lockMovementX: locked,
    lockMovementY: locked,
    lockRotation: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    lockSkewingX: locked,
    lockSkewingY: locked,
    hasControls: !locked,
  });
  if (o instanceof Textbox) o.set('editable', !locked);
}
