import {
  ActiveSelection,
  Canvas,
  FabricImage,
  Group,
  Line,
  Path,
  Point,
  Rect,
  Textbox,
  type FabricObject,
  type TMat2D,
} from 'fabric';
import { useEditorStore } from '../store/editorStore';
import type {
  AlignMode,
  DistributeMode,
  ExportOptions,
  LayerItem,
  LineStyle,
  ObjectKind,
  SelectionInfo,
  StyleChange,
  TransformChange,
} from '../types';
import { LINE_WIDTH, MAX_ZOOM, MIN_ZOOM, ZOOM_STEPS } from '../constants/config';
import { SHAPE_BY_ID } from '../constants/shapes';
import { ensureFont, familyName, fontStack, FONTS } from '../constants/fonts';
import { isTransparent, withAlpha } from '../utils/color';
import { canvasToBlob, downloadBlob, prepareImage, sanitizeFilename } from '../utils/file';
import { clamp, uid } from '../utils/helpers';
import { kvDelete, kvGet, kvSet } from '../utils/storage';
import { eraseAlong } from './eraser';
import { attachGestures } from './gestures';
import { applyLock, applySelectionStyle, KIND_LABEL, kindOf, leaves, meta, PROPS } from './objectMeta';
import { createShape } from './shapeFactory';
import { StrokeBrush } from './StrokeBrush';

const STORAGE_KEY = 'project';
const HISTORY_LIMIT = 60;
const S = () => useEditorStore.getState();

interface MouseOpt {
  e: Event;
  target?: FabricObject;
  scenePoint: Point;
  viewportPoint: Point;
}

interface Draft {
  tool: 'line' | 'arrow';
  start: Point;
  end: Point;
  obj: Line | null;
}

interface SavedProject {
  v: 1;
  name: string;
  snapshot: string;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function ringCursor(diameter: number): string {
  const d = Math.min(120, Math.max(6, Math.round(diameter)));
  const s = d + 6;
  const c = s / 2;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">` +
    `<circle cx="${c}" cy="${c}" r="${d / 2}" fill="none" stroke="#fff" stroke-width="3"/>` +
    `<circle cx="${c}" cy="${c}" r="${d / 2}" fill="none" stroke="#202124" stroke-width="1.2"/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") ${c} ${c}, crosshair`;
}

function snapAngle(start: Point, p: Point): Point {
  const dx = p.x - start.x;
  const dy = p.y - start.y;
  const len = Math.hypot(dx, dy);
  const step = Math.PI / 4;
  const a = Math.round(Math.atan2(dy, dx) / step) * step;
  return new Point(start.x + Math.cos(a) * len, start.y + Math.sin(a) * len);
}

function arrowPath(a: Point, b: Point, width: number, color: string): Path {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const head = Math.max(18, width * 4.5);
  const spread = (28 * Math.PI) / 180;
  const h1 = new Point(b.x - head * Math.cos(angle - spread), b.y - head * Math.sin(angle - spread));
  const h2 = new Point(b.x - head * Math.cos(angle + spread), b.y - head * Math.sin(angle + spread));
  const f = (n: number) => Math.round(n * 100) / 100;
  const d = `M ${f(a.x)} ${f(a.y)} L ${f(b.x)} ${f(b.y)} M ${f(h1.x)} ${f(h1.y)} L ${f(b.x)} ${f(b.y)} L ${f(h2.x)} ${f(h2.y)}`;
  const p = new Path(d, {
    fill: null,
    stroke: color,
    strokeWidth: width,
    strokeLineCap: 'round',
    strokeLineJoin: 'round',
    strokeUniform: true,
  });
  const m = meta(p);
  m.pcKind = 'arrow';
  m.pcName = 'Arrow';
  return p;
}

const canFill = (o: FabricObject) => {
  const k = meta(o).pcKind ?? kindOf(o);
  return !(k === 'stroke' || k === 'line' || k === 'arrow' || k === 'image');
};
const canStroke = (o: FabricObject) => !(o instanceof FabricImage);

function lineStyleOf(o: FabricObject): LineStyle {
  const d = o.strokeDashArray;
  if (!d || d.length === 0) return 'solid';
  return d[0] < 1 ? 'dotted' : 'dashed';
}

export class CanvasEngine {
  canvas: Canvas | null = null;

  private container: HTMLElement | null = null;
  private stage: HTMLElement | null = null;
  private gen = 0;
  private cleanups: Array<() => void> = [];

  // history & persistence
  private suspend = 0;
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  private current = '';
  private commitTimer = 0;
  private saveTimer = 0;
  private busy = false;

  // clipboard
  private clipboard: FabricObject[] = [];
  private pasteCount = 0;
  private addCount = 0;

  private counters: Record<ObjectKind, number> = { shape: 0, text: 0, stroke: 0, line: 0, arrow: 0, image: 0, group: 0 };

  // interaction state
  private spaceDown = false;
  private panPoint: { x: number; y: number } | null = null;
  private erasing: Point | null = null;
  private eraseChanged = false;
  private draft: Draft | null = null;
  private textDown: Point | null = null;
  private abortStroke = false;
  private layersRaf = 0;
  private selRaf = 0;
  private needsFit = true;
  private coarse = false;

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */

  async init(container: HTMLElement, stage: HTMLElement): Promise<void> {
    this.destroy();
    const gen = ++this.gen;
    this.container = container;
    this.stage = stage;
    this.coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.needsFit = true;

    const el = document.createElement('canvas');
    container.appendChild(el);
    const rect = container.getBoundingClientRect();

    const canvas = new Canvas(el, {
      width: Math.max(1, Math.floor(rect.width)),
      height: Math.max(1, Math.floor(rect.height)),
      preserveObjectStacking: true,
      selection: true,
      stopContextMenu: true,
      enableRetinaScaling: true,
    });
    canvas.selectionColor = 'rgba(99, 102, 241, 0.10)';
    canvas.selectionBorderColor = '#6366F1';
    canvas.selectionLineWidth = 1;
    this.canvas = canvas;

    this.bindCanvasEvents(canvas);
    this.bindDomEvents(container);

    const unsub = useEditorStore.subscribe((s, p) => {
      if (s.tool !== p.tool || s.spacePan !== p.spacePan) this.applyToolState();
      else if (s.brush !== p.brush) {
        this.setupBrush();
        this.applyCursors();
      } else if (s.eraserSize !== p.eraserSize || s.zoom !== p.zoom) this.applyCursors();
    });
    this.cleanups.push(unsub);

    this.onResize(rect.width, rect.height);
    S().setReady(false);
    await this.loadSaved();
    if (gen !== this.gen || !this.canvas) return;

    this.applyStageVars();
    this.applyToolState();
    this.current = this.serialize();
    this.undoStack = [];
    this.redoStack = [];
    this.syncAll();
    if (S().stageW > 0 && this.needsFit) this.fit(true);
    S().setReady(true);
  }

  destroy(): void {
    this.gen++;
    if (this.canvas && S().ready) {
      // Persist the latest state synchronously-serialised before tearing down.
      void this.saveNow();
    }
    window.clearTimeout(this.commitTimer);
    window.clearTimeout(this.saveTimer);
    cancelAnimationFrame(this.layersRaf);
    cancelAnimationFrame(this.selRaf);
    this.layersRaf = 0;
    this.selRaf = 0;
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.canvas) {
      void this.canvas.dispose();
      this.canvas = null;
    }
    if (this.container) this.container.innerHTML = '';
    this.container = null;
    this.stage = null;
    this.erasing = null;
    this.draft = null;
    this.panPoint = null;
    this.suspend = 0;
  }

  private bindDomEvents(container: HTMLElement): void {
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) this.onResize(r.width, r.height);
    });
    ro.observe(container);
    this.cleanups.push(() => ro.disconnect());

    const wheel = (e: WheelEvent) => this.onWheel(e);
    container.addEventListener('wheel', wheel, { passive: false });
    this.cleanups.push(() => container.removeEventListener('wheel', wheel));

    const dragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      const files = Array.from(e.dataTransfer?.files ?? []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      e.preventDefault();
      const r = container.getBoundingClientRect();
      const { zoom, panX, panY } = S();
      const p = new Point((e.clientX - r.left - panX) / zoom, (e.clientY - r.top - panY) / zoom);
      files.forEach((f, i) => void this.addImageFile(f, new Point(p.x + i * 30, p.y + i * 30)));
    };
    container.addEventListener('dragover', dragOver);
    container.addEventListener('drop', drop);
    this.cleanups.push(() => {
      container.removeEventListener('dragover', dragOver);
      container.removeEventListener('drop', drop);
    });

    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith('image/'));
      e.preventDefault();
      if (files.length) files.forEach((f) => void this.addImageFile(f));
      else void this.paste();
    };
    document.addEventListener('paste', onPaste);
    this.cleanups.push(() => document.removeEventListener('paste', onPaste));

    const persist = () => {
      if (this.canvas && S().ready) void this.saveNow();
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') persist();
    };
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', onHide);
    this.cleanups.push(() => {
      window.removeEventListener('pagehide', persist);
      document.removeEventListener('visibilitychange', onHide);
    });

    this.cleanups.push(
      attachGestures(container, {
        getView: () => {
          const { zoom, panX, panY } = S();
          return { zoom, panX, panY };
        },
        setView: (z, x, y) => this.setViewport(z, x, y),
        abort: (p) => this.abortInteraction(p),
      }),
    );
  }

  private bindCanvasEvents(c: Canvas): void {
    c.on('object:added', ({ target }) => {
      this.prepareObject(target);
      this.scheduleLayers();
      this.commit();
    });
    c.on('object:removed', () => {
      this.scheduleLayers();
      this.commit();
    });
    c.on('object:modified', ({ target }) => {
      this.normalize(target);
      this.syncSelection();
      this.scheduleLayers();
      this.commit();
    });
    c.on('object:moving', () => this.scheduleSelection());
    c.on('object:scaling', () => this.scheduleSelection());
    c.on('object:rotating', () => this.scheduleSelection());
    c.on('selection:created', () => this.onSelectionChange());
    c.on('selection:updated', () => this.onSelectionChange());
    c.on('selection:cleared', () => this.onSelectionChange());
    c.on('text:changed', () => {
      this.scheduleSelection();
      this.commit(500);
    });
    c.on('text:editing:entered', () => S().setEditingText(true));
    c.on('text:editing:exited', ({ target }) => {
      S().setEditingText(false);
      if (target instanceof Textbox && target.text.trim() === '') {
        c.remove(target);
      }
      this.syncSelection();
      this.commit();
    });
    c.on('path:created', ({ path }) => {
      if (this.abortStroke) {
        this.suspend++;
        c.remove(path);
        this.suspend--;
      }
    });
    c.on('mouse:down', (opt) => this.onMouseDown(opt as unknown as MouseOpt));
    c.on('mouse:move', (opt) => this.onMouseMove(opt as unknown as MouseOpt));
    c.on('mouse:up', (opt) => this.onMouseUp(opt as unknown as MouseOpt));
  }

  /* ------------------------------------------------------------------ */
  /* Objects                                                             */
  /* ------------------------------------------------------------------ */

  private nextName(kind: ObjectKind): string {
    return `${KIND_LABEL[kind]} ${++this.counters[kind]}`;
  }

  private prepareObject(o: FabricObject): void {
    const m = meta(o);
    if (!m.pcId) m.pcId = uid();
    if (!m.pcKind) m.pcKind = kindOf(o);
    if (!m.pcName) m.pcName = this.nextName(m.pcKind);
    applySelectionStyle(o, this.coarse);
    applyLock(o);
    if (S().tool === 'move') o.set('hasControls', false);
  }

  private allObjects(): FabricObject[] {
    return this.canvas?.getObjects() ?? [];
  }

  private findById(id: string): FabricObject | undefined {
    return this.allObjects().find((o) => meta(o).pcId === id);
  }

  /** Re-applies runtime-only properties after loading JSON. */
  private async afterLoad(): Promise<void> {
    const c = this.canvas;
    if (!c) return;
    const families = new Set<string>();
    for (const o of c.getObjects()) {
      for (const leaf of leaves(o)) {
        if (leaf instanceof Textbox) families.add(familyName(leaf.fontFamily));
      }
    }
    await Promise.all([...families].map((f) => ensureFont(f)));
    for (const o of c.getObjects()) {
      this.prepareObject(o);
      for (const leaf of leaves(o)) {
        if (leaf instanceof Textbox) {
          leaf.initDimensions();
          leaf.setCoords();
        }
      }
    }
    (Object.keys(this.counters) as ObjectKind[]).forEach((k) => {
      this.counters[k] = c.getObjects().filter((o) => meta(o).pcKind === k).length;
    });
    c.requestRenderAll();
  }

  private normalize(o: FabricObject): void {
    if (o instanceof ActiveSelection) return;
    const sx = o.scaleX ?? 1;
    const sy = o.scaleY ?? 1;
    if (sx === 1 && sy === 1) return;
    if (o instanceof Rect) {
      o.set({ width: o.width * sx, height: o.height * sy, scaleX: 1, scaleY: 1 });
      o.setCoords();
    } else if (o instanceof Textbox) {
      o.set({ fontSize: Math.max(1, Math.round(o.fontSize * sy)), width: o.width * sx, scaleX: 1, scaleY: 1 });
      o.setCoords();
    }
  }

  private viewCenterScene(): Point {
    const { stageW, stageH, panX, panY, zoom, canvasWidth, canvasHeight } = S();
    const x = (stageW / 2 - panX) / zoom;
    const y = (stageH / 2 - panY) / zoom;
    if (x < 0 || y < 0 || x > canvasWidth || y > canvasHeight) return new Point(canvasWidth / 2, canvasHeight / 2);
    return new Point(x, y);
  }

  private placeAtViewCenter(o: FabricObject, center?: Point): void {
    const c = center ?? this.viewCenterScene();
    const off = center ? 0 : (this.addCount++ % 8) * 24;
    o.set({
      left: c.x - o.getScaledWidth() / 2 + off,
      top: c.y - o.getScaledHeight() / 2 + off,
    });
    o.setCoords();
  }

  addShape(id: string): void {
    const c = this.canvas;
    const def = SHAPE_BY_ID.get(id);
    if (!c || !def) return;
    const obj = createShape(def, S().defaults);
    this.placeAtViewCenter(obj);
    c.add(obj);
    c.setActiveObject(obj);
    S().setTool('select');
    c.requestRenderAll();
  }

  async addText(at?: Point): Promise<void> {
    const c = this.canvas;
    if (!c) return;
    const d = S().defaults.text;
    await ensureFont(d.fontFamily);
    if (!this.canvas) return;
    const p = at ?? this.viewCenterScene();
    const t = new Textbox('Text', {
      left: p.x,
      top: p.y - d.fontSize / 2,
      width: Math.max(360, d.fontSize * 8),
      fontFamily: fontStack(d.fontFamily),
      fontSize: d.fontSize,
      fill: d.fill,
      textAlign: 'left',
      stroke: '#303846',
      strokeWidth: 0,
      paintFirst: 'stroke',
      strokeLineJoin: 'round',
    });
    const m = meta(t);
    m.pcKind = 'text';
    m.pcName = 'Text';
    c.add(t);
    c.setActiveObject(t);
    S().setTool('select');
    t.enterEditing();
    t.selectAll();
    c.requestRenderAll();
  }

  async addImageFile(file: File, at?: Point): Promise<void> {
    const c = this.canvas;
    if (!c) return;
    try {
      const prepared = await prepareImage(file);
      const img = await FabricImage.fromURL(prepared.src);
      if (!this.canvas) return;
      const { canvasWidth: cw, canvasHeight: ch } = S();
      const s = Math.min(1, (cw * 0.7) / prepared.width, (ch * 0.7) / prepared.height);
      img.set({ scaleX: s, scaleY: s });
      const m = meta(img);
      m.pcKind = 'image';
      m.pcName = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Image';
      this.placeAtViewCenter(img, at);
      c.add(img);
      c.setActiveObject(img);
      S().setTool('select');
      c.requestRenderAll();
    } catch {
      S().showToast('Could not load this image', 'error');
    }
  }

  openImagePicker(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = () => {
      Array.from(input.files ?? []).forEach((f, i) => void this.addImageFile(f, i ? this.viewCenterScene().add(new Point(i * 30, i * 30)) : undefined));
    };
    input.click();
  }

  /* ------------------------------------------------------------------ */
  /* Selection helpers                                                   */
  /* ------------------------------------------------------------------ */

  private selectObjects(objs: FabricObject[]): void {
    const c = this.canvas;
    if (!c) return;
    if (objs.length === 0) c.discardActiveObject();
    else if (objs.length === 1) c.setActiveObject(objs[0]);
    else c.setActiveObject(new ActiveSelection(objs, { canvas: c }));
    c.requestRenderAll();
  }

  /** Runs `fn` on the active objects with absolute coordinates, then restores the selection. */
  private withReselect(fn: (objs: FabricObject[]) => void): void {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getActiveObjects();
    if (!objs.length) return;
    c.discardActiveObject();
    fn(objs);
    this.selectObjects(objs.filter((o) => this.allObjects().includes(o)));
    this.commit();
  }

  selectAll(): void {
    const objs = this.allObjects().filter((o) => o.visible);
    this.selectObjects(objs);
  }

  deselect(): void {
    this.canvas?.discardActiveObject();
    this.canvas?.requestRenderAll();
  }

  selectById(id: string, additive = false): void {
    const c = this.canvas;
    const target = this.findById(id);
    if (!c || !target || !target.visible) return;
    if (additive) {
      const cur = c.getActiveObjects();
      const next = cur.includes(target) ? cur.filter((o) => o !== target) : [...cur, target];
      c.discardActiveObject();
      this.selectObjects(next);
    } else {
      c.discardActiveObject();
      c.setActiveObject(target);
      c.requestRenderAll();
    }
    if (S().tool === 'draw' || S().tool === 'eraser' || S().tool === 'line' || S().tool === 'arrow') {
      S().setTool('select');
    }
  }

  isEditingText(): boolean {
    const a = this.canvas?.getActiveObject();
    return a instanceof Textbox && !!a.isEditing;
  }

  hasSelection(): boolean {
    return (this.canvas?.getActiveObjects().length ?? 0) > 0;
  }

  /** Esc: leave text editing → deselect → select tool. */
  escape(): void {
    const c = this.canvas;
    if (!c) return;
    const a = c.getActiveObject();
    if (a instanceof Textbox && a.isEditing) {
      a.exitEditing();
      c.requestRenderAll();
      return;
    }
    if (S().tool !== 'select') S().setTool('select');
    else this.deselect();
  }

  /* ------------------------------------------------------------------ */
  /* Editing commands                                                    */
  /* ------------------------------------------------------------------ */

  deleteSelected(): void {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getActiveObjects();
    if (!objs.length) return;
    c.discardActiveObject();
    this.suspend++;
    objs.forEach((o) => c.remove(o));
    this.suspend--;
    this.commit();
    c.requestRenderAll();
  }

  deleteById(id: string): void {
    const c = this.canvas;
    const o = this.findById(id);
    if (!c || !o) return;
    c.discardActiveObject();
    c.remove(o);
  }

  private async cloneActive(): Promise<FabricObject[]> {
    const c = this.canvas;
    if (!c) return [];
    const objs = c.getActiveObjects();
    if (!objs.length) return [];
    c.discardActiveObject();
    const clones = await Promise.all(objs.map((o) => o.clone(PROPS)));
    this.selectObjects(objs);
    return clones;
  }

  async copy(): Promise<boolean> {
    const clones = await this.cloneActive();
    if (!clones.length) return false;
    this.clipboard = clones;
    this.pasteCount = 0;
    return true;
  }

  private async pasteClones(source: FabricObject[], offset: number): Promise<void> {
    const c = this.canvas;
    if (!c || !source.length) return;
    const clones = await Promise.all(source.map((o) => o.clone(PROPS)));
    c.discardActiveObject();
    this.suspend++;
    clones.forEach((o) => {
      meta(o).pcId = uid();
      o.set({ left: (o.left ?? 0) + offset, top: (o.top ?? 0) + offset });
      o.setCoords();
      c.add(o);
    });
    this.suspend--;
    this.selectObjects(clones);
    this.commit();
  }

  async paste(): Promise<void> {
    if (!this.clipboard.length) return;
    this.pasteCount++;
    await this.pasteClones(this.clipboard, 20 * this.pasteCount);
  }

  async duplicate(): Promise<void> {
    const clones = await this.cloneActive();
    if (!clones.length) return;
    await this.pasteClones(clones, 24);
  }

  nudge(dx: number, dy: number): void {
    const c = this.canvas;
    const a = c?.getActiveObject();
    if (!c || !a || this.isEditingText()) return;
    if (c.getActiveObjects().every((o) => meta(o).pcLocked)) return;
    a.set({ left: (a.left ?? 0) + dx, top: (a.top ?? 0) + dy });
    a.setCoords();
    c.requestRenderAll();
    this.syncSelection();
    this.commit(400);
  }

  /* ---- ordering ---- */

  private sortedByIndex(objs: FabricObject[], desc = false): FabricObject[] {
    const all = this.allObjects();
    const s = [...objs].sort((a, b) => all.indexOf(a) - all.indexOf(b));
    return desc ? s.reverse() : s;
  }

  bringForward(): void {
    const c = this.canvas;
    this.withReselect((objs) => this.sortedByIndex(objs, true).forEach((o) => c?.bringObjectForward(o)));
  }
  sendBackward(): void {
    const c = this.canvas;
    this.withReselect((objs) => this.sortedByIndex(objs).forEach((o) => c?.sendObjectBackwards(o)));
  }
  bringToFront(): void {
    const c = this.canvas;
    this.withReselect((objs) => this.sortedByIndex(objs).forEach((o) => c?.bringObjectToFront(o)));
  }
  sendToBack(): void {
    const c = this.canvas;
    this.withReselect((objs) => this.sortedByIndex(objs, true).forEach((o) => c?.sendObjectToBack(o)));
  }

  /** Layers panel drag & drop: moves `fromId` to the position of `toId`. */
  reorderLayer(fromId: string, toId: string): void {
    const c = this.canvas;
    const from = this.findById(fromId);
    const to = this.findById(toId);
    if (!c || !from || !to || from === to) return;
    const idx = this.allObjects().indexOf(to);
    c.moveObjectTo(from, idx);
    c.requestRenderAll();
    this.scheduleLayers();
    this.commit();
  }

  /* ---- lock / visibility / naming ---- */

  toggleLockSelected(): void {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getActiveObjects();
    if (!objs.length) return;
    const next = !objs.every((o) => meta(o).pcLocked);
    objs.forEach((o) => {
      meta(o).pcLocked = next;
      applyLock(o);
    });
    c.requestRenderAll();
    this.syncSelection();
    this.scheduleLayers();
    this.commit();
  }

  toggleLockById(id: string): void {
    const o = this.findById(id);
    if (!o) return;
    meta(o).pcLocked = !meta(o).pcLocked;
    applyLock(o);
    this.canvas?.requestRenderAll();
    this.syncSelection();
    this.scheduleLayers();
    this.commit();
  }

  toggleVisibleById(id: string): void {
    const c = this.canvas;
    const o = this.findById(id);
    if (!c || !o) return;
    const next = !o.visible;
    if (!next && c.getActiveObjects().includes(o)) c.discardActiveObject();
    o.set('visible', next);
    c.requestRenderAll();
    this.scheduleLayers();
    this.commit();
  }

  renameLayer(id: string, name: string): void {
    const o = this.findById(id);
    const clean = name.trim().slice(0, 60);
    if (!o || !clean) return;
    meta(o).pcName = clean;
    this.scheduleLayers();
    this.syncSelection();
    this.commit();
  }

  /* ---- grouping ---- */

  group(): void {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getActiveObjects();
    if (objs.length < 2) return;
    const sorted = this.sortedByIndex(objs);
    const at = this.allObjects().indexOf(sorted[0]);
    c.discardActiveObject();
    this.suspend++;
    sorted.forEach((o) => c.remove(o));
    const g = new Group(sorted);
    meta(g).pcKind = 'group';
    meta(g).pcName = this.nextName('group');
    c.insertAt(Math.min(at, this.allObjects().length), g);
    this.suspend--;
    c.setActiveObject(g);
    c.requestRenderAll();
    this.commit();
  }

  ungroup(): void {
    const c = this.canvas;
    if (!c) return;
    const g = c.getActiveObject();
    if (!(g instanceof Group) || g instanceof ActiveSelection) return;
    const at = this.allObjects().indexOf(g);
    c.discardActiveObject();
    this.suspend++;
    const items = g.removeAll();
    c.remove(g);
    c.insertAt(Math.max(0, at), ...items);
    this.suspend--;
    this.selectObjects(items);
    this.commit();
  }

  /* ---- align / distribute ---- */

  align(mode: AlignMode): void {
    this.withReselect((objs) => {
      const { canvasWidth: cw, canvasHeight: ch } = S();
      const movable = objs.filter((o) => !meta(o).pcLocked);
      const rects = movable.map((o) => o.getBoundingRect());
      if (!movable.length) return;
      const box =
        movable.length === 1
          ? { left: 0, top: 0, right: cw, bottom: ch }
          : {
              left: Math.min(...rects.map((r) => r.left)),
              top: Math.min(...rects.map((r) => r.top)),
              right: Math.max(...rects.map((r) => r.left + r.width)),
              bottom: Math.max(...rects.map((r) => r.top + r.height)),
            };
      movable.forEach((o, i) => {
        const r = rects[i];
        let dx = 0;
        let dy = 0;
        if (mode === 'left') dx = box.left - r.left;
        if (mode === 'center') dx = (box.left + box.right) / 2 - (r.left + r.width / 2);
        if (mode === 'right') dx = box.right - (r.left + r.width);
        if (mode === 'top') dy = box.top - r.top;
        if (mode === 'middle') dy = (box.top + box.bottom) / 2 - (r.top + r.height / 2);
        if (mode === 'bottom') dy = box.bottom - (r.top + r.height);
        o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
        o.setCoords();
      });
    });
  }

  distribute(mode: DistributeMode): void {
    this.withReselect((objs) => {
      const movable = objs.filter((o) => !meta(o).pcLocked);
      if (movable.length < 3) return;
      const horiz = mode === 'horizontal';
      const items = movable
        .map((o) => ({ o, r: o.getBoundingRect() }))
        .sort((a, b) => (horiz ? a.r.left + a.r.width / 2 - (b.r.left + b.r.width / 2) : a.r.top + a.r.height / 2 - (b.r.top + b.r.height / 2)));
      const first = items[0].r;
      const last = items[items.length - 1].r;
      const start = horiz ? first.left : first.top;
      const end = horiz ? last.left + last.width : last.top + last.height;
      const total = items.reduce((sum, it) => sum + (horiz ? it.r.width : it.r.height), 0);
      const gap = (end - start - total) / (items.length - 1);
      let cursor = start;
      items.forEach(({ o, r }) => {
        const size = horiz ? r.width : r.height;
        const delta = cursor - (horiz ? r.left : r.top);
        if (horiz) o.set('left', (o.left ?? 0) + delta);
        else o.set('top', (o.top ?? 0) + delta);
        o.setCoords();
        cursor += size + gap;
      });
    });
  }

  /* ---- property edits ---- */

  applyTransform(ch: TransformChange): void {
    const c = this.canvas;
    const a = c?.getActiveObject();
    if (!c || !a) return;
    const isMulti = a instanceof ActiveSelection;

    if (!isMulti && ch.angle !== undefined) {
      const center = a.getCenterPoint();
      a.rotate(ch.angle);
      a.setPositionByOrigin(center, 'center', 'center');
    }
    if (!isMulti && (ch.width !== undefined || ch.height !== undefined)) {
      // Displayed size includes the (uniform) stroke, so subtract it to get the inner size.
      const sw = a.strokeWidth ?? 0;
      const w = ch.width !== undefined ? Math.max(1, ch.width - sw) : undefined;
      const h = ch.height !== undefined ? Math.max(1, ch.height - sw) : undefined;
      if (a instanceof Textbox) {
        if (w !== undefined) a.set('width', Math.max(20, w / (a.scaleX || 1)));
      } else if (a instanceof Rect) {
        a.set({
          width: w ?? a.width * (a.scaleX || 1),
          height: h ?? a.height * (a.scaleY || 1),
          scaleX: 1,
          scaleY: 1,
        });
      } else {
        if (w !== undefined) a.set('scaleX', w / (a.width || 1));
        if (h !== undefined) a.set('scaleY', h / (a.height || 1));
      }
    }
    if (ch.x !== undefined || ch.y !== undefined) {
      const bb = a.getBoundingRect();
      a.set({
        left: (a.left ?? 0) + (ch.x !== undefined ? ch.x - bb.left : 0),
        top: (a.top ?? 0) + (ch.y !== undefined ? ch.y - bb.top : 0),
      });
    }
    a.setCoords();
    c.requestRenderAll();
    this.syncSelection();
    this.commit(400);
  }

  applyStyle(ch: StyleChange): void {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getActiveObjects();
    if (!objs.length) return;
    const targets = objs.flatMap((o) => leaves(o));
    const toFont: Textbox[] = [];

    for (const o of targets) {
      if (ch.fill !== undefined && canFill(o)) o.set('fill', isTransparent(ch.fill) ? null : ch.fill);

      if (ch.stroke !== undefined && canStroke(o)) {
        o.set('stroke', isTransparent(ch.stroke) ? null : ch.stroke);
        if (o instanceof Textbox && !o.strokeWidth && !isTransparent(ch.stroke)) o.set('strokeWidth', 2);
      }

      if (ch.strokeWidth !== undefined && canStroke(o)) {
        o.set('strokeWidth', Math.max(0, ch.strokeWidth));
        const style = lineStyleOf(o);
        if (style !== 'solid') this.setDash(o, style);
      }

      if (ch.lineStyle !== undefined && canStroke(o)) this.setDash(o, ch.lineStyle);

      if (ch.rx !== undefined && o instanceof Rect) {
        const max = Math.min(o.width, o.height) / 2;
        const r = clamp(ch.rx, 0, max);
        o.set({ rx: r, ry: r });
      }

      if (o instanceof Textbox) {
        if (ch.fontFamily !== undefined) {
          o.set('fontFamily', fontStack(ch.fontFamily));
          toFont.push(o);
        }
        if (ch.fontSize !== undefined) o.set('fontSize', Math.max(1, ch.fontSize));
        if (ch.bold !== undefined) o.set('fontWeight', ch.bold ? 'bold' : 'normal');
        if (ch.italic !== undefined) o.set('fontStyle', ch.italic ? 'italic' : 'normal');
        if (ch.underline !== undefined) o.set('underline', ch.underline);
        if (ch.align !== undefined) o.set('textAlign', ch.align);
        if (ch.charSpacing !== undefined) o.set('charSpacing', ch.charSpacing);
        if (ch.content !== undefined && !o.isEditing) o.set('text', ch.content);
      }
      o.dirty = true;
    }

    if (ch.opacity !== undefined) objs.forEach((o) => o.set('opacity', clamp(ch.opacity ?? 100, 0, 100) / 100));

    objs.forEach((o) => {
      o.dirty = true;
      o.setCoords();
    });
    c.requestRenderAll();
    this.syncSelection();
    this.scheduleLayers();
    this.commit(400);

    if (toFont.length) {
      const name = ch.fontFamily as string;
      void ensureFont(name).then(() => {
        toFont.forEach((t) => {
          t.initDimensions();
          t.setCoords();
          t.dirty = true;
        });
        this.canvas?.requestRenderAll();
        this.syncSelection();
      });
    }
  }

  private setDash(o: FabricObject, style: LineStyle): void {
    const w = Math.max(o.strokeWidth ?? 1, 2);
    if (style === 'solid') {
      o.set('strokeDashArray', null);
    } else if (style === 'dashed') {
      o.set({ strokeDashArray: [w * 3, w * 2], strokeLineCap: 'butt' });
    } else {
      o.set({ strokeDashArray: [0.1, w * 2.2], strokeLineCap: 'round' });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Tools                                                               */
  /* ------------------------------------------------------------------ */

  private applyToolState(): void {
    const c = this.canvas;
    if (!c) return;
    const { tool, spacePan } = S();
    const hand = tool === 'hand' || spacePan;
    const drawing = tool === 'draw' && !hand;
    const skip = hand || tool === 'draw' || tool === 'eraser' || tool === 'line' || tool === 'arrow';

    if (tool === 'draw' || tool === 'eraser' || tool === 'line' || tool === 'arrow') {
      if (c.getActiveObject()) c.discardActiveObject();
    }
    if (drawing) this.setupBrush();
    c.isDrawingMode = drawing;
    c.selection = (tool === 'select' || tool === 'move' || tool === 'shapes') && !hand;
    c.skipTargetFind = skip;

    const hasControls = tool !== 'move';
    c.getObjects().forEach((o) => o.set('hasControls', hasControls && !meta(o).pcLocked));

    this.applyCursors();
    c.requestRenderAll();
  }

  private applyCursors(): void {
    const c = this.canvas;
    if (!c) return;
    const { tool, spacePan, zoom, brush, eraserSize } = S();
    const hand = tool === 'hand' || spacePan;
    let def = 'default';
    let hover = 'move';
    let move = 'move';
    let draw = 'crosshair';
    if (hand) {
      def = hover = move = this.panPoint ? 'grabbing' : 'grab';
    } else if (tool === 'draw') {
      def = hover = move = draw = ringCursor(brush.size * zoom);
    } else if (tool === 'eraser') {
      def = hover = move = ringCursor(eraserSize * zoom);
    } else if (tool === 'line' || tool === 'arrow') {
      def = hover = move = 'crosshair';
    } else if (tool === 'text') {
      def = 'text';
      hover = 'text';
    }
    c.defaultCursor = def;
    c.hoverCursor = hover;
    c.moveCursor = move;
    c.freeDrawingCursor = draw;
    c.setCursor(def);
  }

  private setupBrush(): void {
    const c = this.canvas;
    if (!c) return;
    const b = S().brush;
    const brush = new StrokeBrush(c);
    brush.width = b.size;
    brush.baseColor = b.color;
    brush.strokeOpacity = b.opacity / 100;
    brush.color = withAlpha(b.color, b.opacity / 100);
    brush.strokeLineCap = b.type === 'round' ? 'round' : 'square';
    brush.strokeLineJoin = b.type === 'round' ? 'round' : 'miter';
    c.freeDrawingBrush = brush;
  }

  setSpace(v: boolean): void {
    if (this.spaceDown === v) return;
    this.spaceDown = v;
    S().setSpacePan(v);
  }

  /* ---- pointer handling ---- */

  private onMouseDown(opt: MouseOpt): void {
    const e = opt.e as MouseEvent;
    const { tool, spacePan } = S();
    if (spacePan || tool === 'hand' || e.button === 1) {
      this.panPoint = { x: opt.viewportPoint.x, y: opt.viewportPoint.y };
      this.applyCursors();
      return;
    }
    if (tool === 'eraser') this.startErase(opt.scenePoint);
    else if (tool === 'line' || tool === 'arrow') this.draft = { tool, start: opt.scenePoint, end: opt.scenePoint, obj: null };
    else if (tool === 'text') this.textDown = opt.scenePoint;
  }

  private onMouseMove(opt: MouseOpt): void {
    if (this.panPoint) {
      const dx = opt.viewportPoint.x - this.panPoint.x;
      const dy = opt.viewportPoint.y - this.panPoint.y;
      this.panPoint = { x: opt.viewportPoint.x, y: opt.viewportPoint.y };
      this.panBy(dx, dy);
      return;
    }
    if (this.erasing) {
      this.eraseTo(opt.scenePoint);
      return;
    }
    if (this.draft) this.moveDraft(opt.scenePoint, (opt.e as MouseEvent).shiftKey);
  }

  private onMouseUp(opt: MouseOpt): void {
    this.abortStroke = false;
    if (this.panPoint) {
      this.panPoint = null;
      this.applyCursors();
      return;
    }
    if (this.erasing) {
      this.endErase();
      return;
    }
    if (this.draft) {
      this.endDraft();
      return;
    }
    if (S().tool === 'text' && this.textDown) {
      const down = this.textDown;
      this.textDown = null;
      if (down.distanceFrom(opt.scenePoint) > 6) return;
      const target = opt.target;
      if (target instanceof Textbox) {
        this.canvas?.setActiveObject(target);
        target.enterEditing();
        target.selectAll();
        S().setTool('select');
      } else {
        void this.addText(opt.scenePoint);
      }
    }
  }

  /** A second finger landed: cancel what the first finger started. */
  private abortInteraction(_pointer: { id: number; x: number; y: number }): void {
    const c = this.canvas;
    if (!c) return;
    this.panPoint = null;
    if (this.erasing) this.endErase();
    if (this.draft) {
      if (this.draft.obj) {
        this.suspend++;
        c.remove(this.draft.obj);
        this.suspend--;
      }
      this.draft = null;
    }
    this.textDown = null;
    // Fabric finishes the first finger's stroke when the fingers lift; discard that path then.
    this.abortStroke = true;
    window.setTimeout(() => {
      this.abortStroke = false;
    }, 1500);
    c.requestRenderAll();
  }

  /* ---- eraser ---- */

  private startErase(p: Point): void {
    this.erasing = p;
    this.eraseChanged = false;
    this.suspend++;
    if (eraseAlong(this.canvas as Canvas, p, p, S().eraserSize / 2)) this.eraseChanged = true;
    this.canvas?.requestRenderAll();
  }

  private eraseTo(p: Point): void {
    const c = this.canvas;
    if (!c || !this.erasing) return;
    if (eraseAlong(c, this.erasing, p, S().eraserSize / 2)) this.eraseChanged = true;
    this.erasing = p;
    c.requestRenderAll();
  }

  private endErase(): void {
    if (!this.erasing) return;
    this.erasing = null;
    this.suspend = Math.max(0, this.suspend - 1);
    if (this.eraseChanged) this.commit();
    this.eraseChanged = false;
    this.scheduleLayers();
  }

  /* ---- line / arrow drafts ---- */

  private moveDraft(p: Point, shift: boolean): void {
    const c = this.canvas;
    const d = this.draft;
    if (!c || !d) return;
    const end = shift ? snapAngle(d.start, p) : p;
    d.end = end;
    if (!d.obj) {
      if (d.start.distanceFrom(end) < 3) return;
      const line = new Line([d.start.x, d.start.y, end.x, end.y], {
        stroke: S().defaults.stroke,
        strokeWidth: LINE_WIDTH,
        strokeLineCap: 'round',
        strokeUniform: true,
        selectable: false,
        evented: false,
      });
      meta(line).pcKind = d.tool === 'arrow' ? 'arrow' : 'line';
      meta(line).pcName = d.tool === 'arrow' ? 'Arrow' : 'Line';
      this.suspend++;
      c.add(line);
      this.suspend--;
      d.obj = line;
    } else {
      d.obj.set({ x2: end.x, y2: end.y });
      d.obj.setCoords();
    }
    c.requestRenderAll();
  }

  private endDraft(): void {
    const c = this.canvas;
    const d = this.draft;
    this.draft = null;
    if (!c || !d || !d.obj) return;
    const line = d.obj;
    if (d.start.distanceFrom(d.end) < 4) {
      this.suspend++;
      c.remove(line);
      this.suspend--;
      return;
    }
    let final: FabricObject = line;
    if (d.tool === 'arrow') {
      const arrow = arrowPath(d.start, d.end, LINE_WIDTH, S().defaults.stroke);
      this.suspend++;
      c.remove(line);
      c.add(arrow);
      this.suspend--;
      final = arrow;
    } else {
      line.set({ selectable: true, evented: true });
      line.setCoords();
    }
    S().setTool('select');
    c.setActiveObject(final);
    c.requestRenderAll();
    this.commit();
  }

  /* ------------------------------------------------------------------ */
  /* Viewport                                                            */
  /* ------------------------------------------------------------------ */

  private onResize(w: number, h: number): void {
    const c = this.canvas;
    if (!c || w <= 0 || h <= 0) return;
    const s = S();
    const ow = s.stageW;
    const oh = s.stageH;
    c.setDimensions({ width: Math.floor(w), height: Math.floor(h) });
    s.setStageSize(Math.floor(w), Math.floor(h));
    if (this.needsFit && S().ready) {
      this.fit(true);
    } else if (ow > 0 && oh > 0) {
      this.setViewport(s.zoom, s.panX + (w - ow) / 2, s.panY + (h - oh) / 2);
    }
  }

  private setViewport(zoom: number, panX: number, panY: number): void {
    const c = this.canvas;
    if (!c) return;
    const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    const { stageW, stageH, canvasWidth, canvasHeight } = S();
    const margin = 80;
    const px = stageW > 0 ? clamp(panX, margin - canvasWidth * z, stageW - margin) : panX;
    const py = stageH > 0 ? clamp(panY, margin - canvasHeight * z, stageH - margin) : panY;
    const vpt: TMat2D = [z, 0, 0, z, px, py];
    c.setViewportTransform(vpt);
    S().setViewport({ zoom: z, panX: px, panY: py });
    this.applyStageVars();
    c.requestRenderAll();
  }

  applyStageVars(): void {
    const st = this.stage;
    if (!st) return;
    const s = S();
    let grid = s.gridSize * s.zoom;
    while (grid > 0 && grid < 8) grid *= 2;
    st.style.setProperty('--z', String(s.zoom));
    st.style.setProperty('--tx', `${s.panX}px`);
    st.style.setProperty('--ty', `${s.panY}px`);
    st.style.setProperty('--cw', String(s.canvasWidth));
    st.style.setProperty('--ch', String(s.canvasHeight));
    st.style.setProperty('--page-bg', s.canvasBg);
    st.style.setProperty('--grid', `${grid}px`);
  }

  zoomAt(zoom: number, cx: number, cy: number): void {
    const { zoom: z0, panX, panY } = S();
    const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    const k = z / z0;
    this.setViewport(z, cx - (cx - panX) * k, cy - (cy - panY) * k);
  }

  zoomToCenter(zoom: number): void {
    const { stageW, stageH } = S();
    this.zoomAt(zoom, stageW / 2, stageH / 2);
  }

  zoomIn(): void {
    const z = S().zoom;
    const next = ZOOM_STEPS.find((s) => s > z + 0.001) ?? MAX_ZOOM;
    this.zoomToCenter(next);
  }

  zoomOut(): void {
    const z = S().zoom;
    const prev = [...ZOOM_STEPS].reverse().find((s) => s < z - 0.001) ?? MIN_ZOOM;
    this.zoomToCenter(prev);
  }

  zoom100(): void {
    this.zoomToCenter(1);
  }

  fit(initial = false): void {
    const { stageW, stageH, canvasWidth, canvasHeight } = S();
    if (stageW <= 0 || stageH <= 0) return;
    const pad = this.coarse || stageW < 700 ? 20 : 64;
    let z = Math.min((stageW - pad * 2) / canvasWidth, (stageH - pad * 2) / canvasHeight);
    if (initial) z = Math.min(z, 1);
    z = clamp(z, MIN_ZOOM, MAX_ZOOM);
    this.needsFit = false;
    this.setViewport(z, (stageW - canvasWidth * z) / 2, (stageH - canvasHeight * z) / 2);
  }

  panBy(dx: number, dy: number): void {
    const { zoom, panX, panY } = S();
    this.setViewport(zoom, panX + dx, panY + dy);
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const rect = this.container?.getBoundingClientRect();
    if (!rect) return;
    if (e.ctrlKey || e.metaKey) {
      const factor = Math.exp(-e.deltaY * 0.0015);
      this.zoomAt(S().zoom * factor, e.clientX - rect.left, e.clientY - rect.top);
    } else if (e.shiftKey) {
      this.panBy(-(e.deltaY || e.deltaX), 0);
    } else {
      this.panBy(-e.deltaX, -e.deltaY);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Canvas / project                                                    */
  /* ------------------------------------------------------------------ */

  setCanvasSize(width: number, height: number): void {
    const w = clamp(Math.round(width), 16, 8000);
    const h = clamp(Math.round(height), 16, 8000);
    S().setCanvasMeta({ width: w, height: h });
    this.fit();
    this.commit();
  }

  setBackground(color: string): void {
    S().setCanvasMeta({ bg: color });
    this.applyStageVars();
    this.commit(300);
  }

  setGridSize(size: number): void {
    S().setGridSize(clamp(Math.round(size), 4, 400));
    this.applyStageVars();
  }

  async clearCanvas(): Promise<void> {
    const c = this.canvas;
    if (!c) return;
    c.discardActiveObject();
    this.suspend++;
    c.remove(...c.getObjects());
    this.suspend--;
    this.commit();
    c.requestRenderAll();
  }

  async newProject(width: number, height: number, bg: string): Promise<void> {
    const c = this.canvas;
    if (!c) return;
    window.clearTimeout(this.commitTimer);
    c.discardActiveObject();
    this.suspend++;
    c.remove(...c.getObjects());
    this.suspend--;
    S().setCanvasMeta({ width: clamp(Math.round(width), 16, 8000), height: clamp(Math.round(height), 16, 8000), bg });
    S().setProjectName('Untitled Project');
    this.counters = { shape: 0, text: 0, stroke: 0, line: 0, arrow: 0, image: 0, group: 0 };
    this.undoStack = [];
    this.redoStack = [];
    this.current = this.serialize();
    this.updateHistoryFlags();
    this.applyStageVars();
    this.fit(true);
    this.syncAll();
    await this.saveNow();
  }

  /* ------------------------------------------------------------------ */
  /* History                                                             */
  /* ------------------------------------------------------------------ */

  private serialize(): string {
    const c = this.canvas;
    const s = S();
    return JSON.stringify({
      w: s.canvasWidth,
      h: s.canvasHeight,
      bg: s.canvasBg,
      data: c ? c.toObject(PROPS) : { objects: [] },
    });
  }

  private async applySnapshot(snap: string): Promise<void> {
    const c = this.canvas;
    if (!c) return;
    const parsed = JSON.parse(snap) as { w: number; h: number; bg: string; data: Record<string, unknown> };
    this.suspend++;
    try {
      const vpt = [...c.viewportTransform] as TMat2D;
      c.discardActiveObject();
      await c.loadFromJSON(parsed.data);
      c.setViewportTransform(vpt);
      S().setCanvasMeta({ width: parsed.w, height: parsed.h, bg: parsed.bg });
      this.applyStageVars();
      await this.afterLoad();
    } finally {
      this.suspend--;
    }
  }

  commit(delay = 0): void {
    if (this.suspend > 0 || !this.canvas) return;
    S().setSaveStatus('saving');
    window.clearTimeout(this.commitTimer);
    this.commitTimer = window.setTimeout(() => this.pushHistory(), delay);
  }

  private flushCommit(): void {
    if (this.commitTimer) {
      window.clearTimeout(this.commitTimer);
      this.commitTimer = 0;
      this.pushHistory();
    }
  }

  private pushHistory(): void {
    this.commitTimer = 0;
    if (!this.canvas || this.suspend > 0) return;
    const snap = this.serialize();
    if (snap !== this.current) {
      this.undoStack.push(this.current);
      if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift();
      this.current = snap;
      this.redoStack = [];
      this.updateHistoryFlags();
    }
    this.scheduleSave();
  }

  private updateHistoryFlags(): void {
    S().setHistoryFlags(this.undoStack.length > 0, this.redoStack.length > 0);
  }

  async undo(): Promise<void> {
    if (this.busy || this.isEditingText()) return;
    this.flushCommit();
    const prev = this.undoStack.pop();
    if (prev === undefined) return;
    this.busy = true;
    try {
      this.redoStack.push(this.current);
      this.current = prev;
      await this.applySnapshot(prev);
    } finally {
      this.busy = false;
      this.updateHistoryFlags();
      this.syncAll();
      this.scheduleSave();
    }
  }

  async redo(): Promise<void> {
    if (this.busy || this.isEditingText()) return;
    this.flushCommit();
    const next = this.redoStack.pop();
    if (next === undefined) return;
    this.busy = true;
    try {
      this.undoStack.push(this.current);
      this.current = next;
      await this.applySnapshot(next);
    } finally {
      this.busy = false;
      this.updateHistoryFlags();
      this.syncAll();
      this.scheduleSave();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Persistence                                                         */
  /* ------------------------------------------------------------------ */

  private scheduleSave(): void {
    S().setSaveStatus('saving');
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => void this.saveNow(), 600);
  }

  async saveNow(): Promise<void> {
    if (!this.canvas) return;
    const payload: SavedProject = { v: 1, name: S().projectName, snapshot: this.serialize() };
    await kvSet(STORAGE_KEY, JSON.stringify(payload));
    S().setSaveStatus('saved');
  }

  async forceSave(): Promise<void> {
    this.flushCommit();
    window.clearTimeout(this.saveTimer);
    await this.saveNow();
    S().showToast('Project saved', 'success');
  }

  /** Called when the project name changes. */
  nameChanged(): void {
    this.scheduleSave();
  }

  private async loadSaved(): Promise<void> {
    try {
      const raw = await kvGet(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SavedProject;
      if (saved.name) S().setProjectName(saved.name);
      if (saved.snapshot) await this.applySnapshot(saved.snapshot);
    } catch {
      S().showToast('Saved project could not be restored', 'error');
      await kvDelete(STORAGE_KEY);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Store sync                                                          */
  /* ------------------------------------------------------------------ */

  private onSelectionChange(): void {
    const c = this.canvas;
    const a = c?.getActiveObject();
    if (a instanceof ActiveSelection) {
      applySelectionStyle(a, this.coarse);
      a.set({ hasControls: !a.getObjects().every((o) => meta(o).pcLocked) && S().tool !== 'move' });
    }
    this.syncSelection();
    this.scheduleLayers();
  }

  syncAll(): void {
    this.syncSelection();
    this.syncLayers();
    this.updateHistoryFlags();
  }

  private scheduleSelection(): void {
    if (this.selRaf) return;
    this.selRaf = requestAnimationFrame(() => {
      this.selRaf = 0;
      this.syncSelection();
    });
  }

  private scheduleLayers(): void {
    if (this.layersRaf) return;
    this.layersRaf = requestAnimationFrame(() => {
      this.layersRaf = 0;
      this.syncLayers();
    });
  }

  private syncLayers(): void {
    const c = this.canvas;
    if (!c) return;
    const active = new Set(c.getActiveObjects());
    const items: LayerItem[] = c
      .getObjects()
      .map((o) => ({
        id: meta(o).pcId ?? '',
        name: meta(o).pcName ?? KIND_LABEL[kindOf(o)],
        kind: kindOf(o),
        visible: o.visible !== false,
        locked: !!meta(o).pcLocked,
        selected: active.has(o),
      }))
      .reverse();
    S().setLayers(items);
  }

  private syncSelection(): void {
    S().setSelection(this.buildSelection());
  }

  private buildSelection(): SelectionInfo | null {
    const c = this.canvas;
    const active = c?.getActiveObject();
    if (!c || !active) return null;
    const objs = c.getActiveObjects();
    if (!objs.length) return null;

    const first = objs[0];
    const multi = objs.length > 1;
    const kind = multi ? 'multi' : kindOf(first);
    const bb = active.getBoundingRect();
    const leaf = leaves(first)[0] ?? first;
    const fill = typeof leaf.fill === 'string' ? leaf.fill : 'transparent';
    const stroke = typeof leaf.stroke === 'string' ? leaf.stroke : 'transparent';

    let text: SelectionInfo['text'] = null;
    if (!multi && first instanceof Textbox) {
      text = {
        content: first.text,
        fontFamily: familyName(first.fontFamily),
        fontSize: Math.round(first.fontSize),
        bold: first.fontWeight === 'bold' || Number(first.fontWeight) >= 600,
        italic: first.fontStyle === 'italic',
        underline: !!first.underline,
        align: (first.textAlign as 'left' | 'center' | 'right') ?? 'left',
        charSpacing: Math.round(first.charSpacing ?? 0),
      };
    }

    const kinds = objs.map((o) => kindOf(o));
    return {
      ids: objs.map((o) => meta(o).pcId ?? ''),
      count: objs.length,
      kind,
      name: multi ? `${objs.length} objects` : (meta(first).pcName ?? KIND_LABEL[kindOf(first)]),
      x: round1(bb.left),
      y: round1(bb.top),
      width: round1(multi ? bb.width : first.getScaledWidth()),
      height: round1(multi ? bb.height : first.getScaledHeight()),
      angle: multi ? 0 : round1(first.angle ?? 0),
      fill,
      stroke,
      strokeWidth: leaf.strokeWidth ?? 0,
      opacity: Math.round((first.opacity ?? 1) * 100),
      rx: first instanceof Rect ? Math.round(first.rx ?? 0) : 0,
      lineStyle: lineStyleOf(leaf),
      hasFill: objs.some((o) => leaves(o).some(canFill)),
      hasStroke: objs.some((o) => leaves(o).some(canStroke)),
      hasCornerRadius: !multi && first instanceof Rect,
      locked: objs.every((o) => !!meta(o).pcLocked),
      canGroup: multi,
      canUngroup: !multi && first instanceof Group,
      text: kinds.length ? text : null,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Export                                                              */
  /* ------------------------------------------------------------------ */

  /** Small PNG (transparent background) of the artboard for the export preview. */
  previewDataURL(maxSide = 480): string | null {
    const c = this.canvas;
    if (!c) return null;
    const { canvasWidth: w, canvasHeight: h } = S();
    const multiplier = Math.min(1, maxSide / Math.max(w, h));
    return c.toDataURL({ format: 'png', multiplier, left: 0, top: 0, width: w, height: h, enableRetinaScaling: false });
  }

  async exportProject(o: ExportOptions): Promise<void> {
    const c = this.canvas;
    if (!c) throw new Error('Canvas is not ready');
    const { canvasWidth: w, canvasHeight: h } = S();
    const base = sanitizeFilename(o.name);
    const bg = o.format === 'jpg' ? o.background : o.transparent ? null : o.background;

    if (o.format === 'svg') {
      const prev = c.backgroundColor;
      if (bg) c.backgroundColor = bg;
      let svg: string;
      try {
        svg = c.toSVG({ viewBox: { x: 0, y: 0, width: w, height: h }, width: `${w}`, height: `${h}` });
      } finally {
        c.backgroundColor = prev;
      }
      svg = this.embedFontsInSvg(svg);
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${base}.svg`);
      return;
    }

    const maxScale = 16000 / Math.max(w, h);
    const scale = Math.max(0.1, Math.min(o.scale, maxScale));
    const layer = c.toCanvasElement(scale, { left: 0, top: 0, width: w, height: h });
    let out = layer;
    if (bg) {
      out = document.createElement('canvas');
      out.width = layer.width;
      out.height = layer.height;
      const ctx = out.getContext('2d');
      if (!ctx) throw new Error('2D context unavailable');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(layer, 0, 0);
    }
    const isPng = o.format === 'png';
    const blob = await canvasToBlob(out, isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : o.quality);
    downloadBlob(blob, `${base}.${isPng ? 'png' : 'jpg'}`);
  }

  private embedFontsInSvg(svg: string): string {
    const c = this.canvas;
    if (!c) return svg;
    const names = new Set<string>();
    for (const o of c.getObjects()) {
      for (const leaf of leaves(o)) {
        if (leaf instanceof Textbox) names.add(familyName(leaf.fontFamily));
      }
    }
    const google = FONTS.filter((f) => f.google && names.has(f.name)).map((f) => f.name);
    if (!google.length) return svg;
    const plain = ['Bebas Neue', 'Pacifico'];
    const families = google
      .map((n) => `family=${n.replace(/ /g, '+')}${plain.includes(n) ? '' : ':wght@400;700'}`)
      .join('&');
    const style = `<style>@import url('https://fonts.googleapis.com/css2?${families}&amp;display=swap');</style>`;
    const idx = svg.indexOf('<svg');
    const close = idx >= 0 ? svg.indexOf('>', idx) : -1;
    if (close < 0) return svg;
    return svg.slice(0, close + 1) + style + svg.slice(close + 1);
  }

}

export const engine = new CanvasEngine();
