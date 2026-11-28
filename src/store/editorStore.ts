import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BrushSettings,
  Defaults,
  LayerItem,
  MobileSheet,
  ModalId,
  SaveStatus,
  SelectionInfo,
  ToolId,
} from '../types';
import { COLOR, DEFAULTS, DEFAULT_BRUSH, DEFAULT_CANVAS, DEFAULT_ERASER_SIZE } from '../constants/config';
import { colorsEqual } from '../utils/color';

export interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface EditorState {
  tool: ToolId;
  brush: BrushSettings;
  eraserSize: number;
  defaults: Defaults;

  projectName: string;
  saveStatus: SaveStatus;
  canvasWidth: number;
  canvasHeight: number;
  canvasBg: string;

  zoom: number;
  panX: number;
  panY: number;
  stageW: number;
  stageH: number;
  showGrid: boolean;
  showRulers: boolean;
  gridSize: number;
  spacePan: boolean;

  selection: SelectionInfo | null;
  layers: LayerItem[];
  canUndo: boolean;
  canRedo: boolean;
  editingText: boolean;
  ready: boolean;

  recentColors: string[];
  rightTab: 'properties' | 'layers';
  modal: ModalId;
  mobileSheet: MobileSheet;
  toast: Toast | null;

  setTool: (tool: ToolId) => void;
  setBrush: (patch: Partial<BrushSettings>) => void;
  setEraserSize: (size: number) => void;
  setDefaults: (patch: Partial<Defaults>) => void;
  setTextDefaults: (patch: Partial<Defaults['text']>) => void;
  setProjectName: (name: string) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setCanvasMeta: (meta: { width?: number; height?: number; bg?: string }) => void;
  setViewport: (v: { zoom: number; panX: number; panY: number }) => void;
  setStageSize: (w: number, h: number) => void;
  setShowGrid: (v: boolean) => void;
  setShowRulers: (v: boolean) => void;
  setGridSize: (v: number) => void;
  setSpacePan: (v: boolean) => void;
  setSelection: (s: SelectionInfo | null) => void;
  setLayers: (l: LayerItem[]) => void;
  setHistoryFlags: (canUndo: boolean, canRedo: boolean) => void;
  setEditingText: (v: boolean) => void;
  setReady: (v: boolean) => void;
  addRecentColor: (color: string) => void;
  setRightTab: (tab: 'properties' | 'layers') => void;
  openModal: (modal: ModalId) => void;
  setMobileSheet: (sheet: MobileSheet) => void;
  showToast: (message: string, tone?: Toast['tone']) => void;
  clearToast: (id: number) => void;
}

let toastId = 0;

export const useEditorStore = create<EditorState>()(
  persist(
    (set) => ({
      tool: 'select',
      brush: DEFAULT_BRUSH,
      eraserSize: DEFAULT_ERASER_SIZE,
      defaults: DEFAULTS,

      projectName: 'Untitled Project',
      saveStatus: 'saved',
      canvasWidth: DEFAULT_CANVAS.width,
      canvasHeight: DEFAULT_CANVAS.height,
      canvasBg: COLOR.canvasBg,

      zoom: 1,
      panX: 0,
      panY: 0,
      stageW: 0,
      stageH: 0,
      showGrid: false,
      showRulers: false,
      gridSize: 20,
      spacePan: false,

      selection: null,
      layers: [],
      canUndo: false,
      canRedo: false,
      editingText: false,
      ready: false,

      recentColors: [],
      rightTab: 'properties',
      modal: null,
      mobileSheet: null,
      toast: null,

      setTool: (tool) => set({ tool }),
      setBrush: (patch) => set((s) => ({ brush: { ...s.brush, ...patch } })),
      setEraserSize: (eraserSize) => set({ eraserSize }),
      setDefaults: (patch) => set((s) => ({ defaults: { ...s.defaults, ...patch } })),
      setTextDefaults: (patch) => set((s) => ({ defaults: { ...s.defaults, text: { ...s.defaults.text, ...patch } } })),
      setProjectName: (projectName) => set({ projectName }),
      setSaveStatus: (saveStatus) => set((s) => (s.saveStatus === saveStatus ? s : { saveStatus })),
      setCanvasMeta: ({ width, height, bg }) =>
        set((s) => ({
          canvasWidth: width ?? s.canvasWidth,
          canvasHeight: height ?? s.canvasHeight,
          canvasBg: bg ?? s.canvasBg,
        })),
      setViewport: ({ zoom, panX, panY }) => set({ zoom, panX, panY }),
      setStageSize: (stageW, stageH) => set({ stageW, stageH }),
      setShowGrid: (showGrid) => set({ showGrid }),
      setShowRulers: (showRulers) => set({ showRulers }),
      setGridSize: (gridSize) => set({ gridSize }),
      setSpacePan: (spacePan) => set({ spacePan }),
      setSelection: (selection) => set({ selection }),
      setLayers: (layers) => set({ layers }),
      setHistoryFlags: (canUndo, canRedo) => set({ canUndo, canRedo }),
      setEditingText: (editingText) => set({ editingText }),
      setReady: (ready) => set({ ready }),
      addRecentColor: (color) =>
        set((s) => {
          if (!color || color === 'transparent') return s;
          const next = [color, ...s.recentColors.filter((c) => !colorsEqual(c, color))].slice(0, 12);
          return { recentColors: next };
        }),
      setRightTab: (rightTab) => set({ rightTab }),
      openModal: (modal) => set({ modal }),
      setMobileSheet: (mobileSheet) => set({ mobileSheet }),
      showToast: (message, tone = 'info') => set({ toast: { id: ++toastId, message, tone } }),
      clearToast: (id) => set((s) => (s.toast && s.toast.id === id ? { toast: null } : s)),
    }),
    {
      name: 'pixelcraft-ui',
      version: 1,
      partialize: (s) => ({
        recentColors: s.recentColors,
        showGrid: s.showGrid,
        showRulers: s.showRulers,
        gridSize: s.gridSize,
        brush: s.brush,
        eraserSize: s.eraserSize,
        defaults: s.defaults,
      }),
    },
  ),
);
