export interface GestureView {
  zoom: number;
  panX: number;
  panY: number;
}

export interface GestureHost {
  getView: () => GestureView;
  setView: (zoom: number, panX: number, panY: number) => void;
  /** Called once when a second finger lands: cancel any stroke/drag the first finger started. */
  abort: (pointer: { id: number; x: number; y: number }) => void;
}

interface P {
  x: number;
  y: number;
}

/**
 * Two-finger pinch-zoom + pan for touch devices. Listens in the capture phase
 * so Fabric never sees the second finger. Mouse / pen input is ignored.
 */
export function attachGestures(el: HTMLElement, host: GestureHost): () => void {
  const pointers = new Map<number, P>();
  let active = false;
  let suppress = false; // swallow the leftover finger until everything is lifted
  let start: { center: P; dist: number; view: GestureView } | null = null;

  const rel = (e: PointerEvent): P => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const two = (): [P, P] | null => {
    const v = [...pointers.values()];
    return v.length >= 2 ? [v[0], v[1]] : null;
  };

  const beginGesture = () => {
    const t = two();
    if (!t) return;
    const [a, b] = t;
    start = {
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      view: host.getView(),
    };
    active = true;
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    const first = [...pointers.entries()][0];
    pointers.set(e.pointerId, rel(e));
    if (suppress) {
      e.stopPropagation();
      return;
    }
    if (pointers.size === 2 && first) {
      e.stopPropagation();
      e.preventDefault();
      host.abort({ id: first[0], x: first[1].x, y: first[1].y });
      beginGesture();
    } else if (pointers.size > 2) {
      e.stopPropagation();
    }
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, rel(e));
    if (suppress) {
      e.stopPropagation();
      return;
    }
    if (active && start) {
      e.stopPropagation();
      e.preventDefault();
      const t = two();
      if (!t) return;
      const [a, b] = t;
      const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const v = start.view;
      const zoom = v.zoom * (dist / start.dist);
      // Keep the scene point that was under the initial centre under the current centre.
      const sx = (start.center.x - v.panX) / v.zoom;
      const sy = (start.center.y - v.panY) / v.zoom;
      host.setView(zoom, center.x - sx * zoom, center.y - sy * zoom);
    }
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    const had = pointers.delete(e.pointerId);
    if (!had) return;
    if (active) {
      e.stopPropagation();
      if (pointers.size < 2) {
        active = false;
        start = null;
        if (pointers.size === 1) suppress = true;
      }
    } else if (suppress) {
      e.stopPropagation();
    }
    if (pointers.size === 0) suppress = false;
  };

  const opts = { capture: true } as const;
  el.addEventListener('pointerdown', onDown, opts);
  el.addEventListener('pointermove', onMove, opts);
  el.addEventListener('pointerup', onUp, opts);
  el.addEventListener('pointercancel', onUp, opts);

  return () => {
    el.removeEventListener('pointerdown', onDown, opts);
    el.removeEventListener('pointermove', onMove, opts);
    el.removeEventListener('pointerup', onUp, opts);
    el.removeEventListener('pointercancel', onUp, opts);
  };
}
