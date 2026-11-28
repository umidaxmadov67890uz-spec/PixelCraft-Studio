import type { BrushSettings, Defaults } from '../types';

export const PALETTE: string[] = [
  '#000000',
  '#FFFFFF',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#EAB308',
  '#22C55E',
  '#10B981',
  '#06B6D4',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#A855F7',
  '#EC4899',
  '#F43F5E',
  '#64748B',
  '#78716C',
];

export const COLOR = {
  primary: '#6366F1',
  objectFill: '#6366F1',
  objectStroke: '#303846',
  text: '#202124',
  brush: '#202124',
  canvasBg: '#FFFFFF',
} as const;

export const DEFAULT_BRUSH: BrushSettings = {
  color: COLOR.brush,
  size: 6,
  opacity: 100,
  type: 'round',
};

export const DEFAULT_ERASER_SIZE = 24;

export const DEFAULTS: Defaults = {
  fill: COLOR.objectFill,
  stroke: COLOR.objectStroke,
  strokeWidth: 2,
  text: { fontFamily: 'Inter', fontSize: 64, fill: COLOR.text },
};

export const LINE_WIDTH = 4;

export const DEFAULT_CANVAS = { width: 1920, height: 1080 };

export const CANVAS_PRESETS: { label: string; width: number; height: number }[] = [
  { label: 'Full HD (16:9)', width: 1920, height: 1080 },
  { label: 'HD (16:9)', width: 1280, height: 720 },
  { label: 'Square', width: 1080, height: 1080 },
  { label: 'Story (9:16)', width: 1080, height: 1920 },
  { label: 'Instagram Portrait', width: 1080, height: 1350 },
  { label: 'A4 (300 dpi)', width: 2480, height: 3508 },
];

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 5;
export const ZOOM_STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5];
export const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.5, 2];
