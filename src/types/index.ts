export type ToolId =
  | 'select'
  | 'move'
  | 'draw'
  | 'eraser'
  | 'text'
  | 'shapes'
  | 'line'
  | 'arrow'
  | 'image'
  | 'hand';

export type ObjectKind = 'shape' | 'text' | 'stroke' | 'line' | 'arrow' | 'image' | 'group';

export type BrushType = 'round' | 'square';
export type LineStyle = 'solid' | 'dashed' | 'dotted';
export type TextAlign = 'left' | 'center' | 'right';
export type SaveStatus = 'saved' | 'saving';
export type ExportFormat = 'png' | 'jpg' | 'svg';

export interface BrushSettings {
  color: string;
  size: number;
  opacity: number; // 0..100
  type: BrushType;
}

export interface TextDefaults {
  fontFamily: string;
  fontSize: number;
  fill: string;
}

export interface Defaults {
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: TextDefaults;
}

export interface TextInfo {
  content: string;
  fontFamily: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: TextAlign;
  charSpacing: number;
}

export interface SelectionInfo {
  ids: string[];
  count: number;
  /** 'multi' when several objects are selected */
  kind: ObjectKind | 'multi';
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number; // 0..100
  rx: number;
  lineStyle: LineStyle;
  hasFill: boolean;
  hasStroke: boolean;
  hasCornerRadius: boolean;
  locked: boolean;
  canGroup: boolean;
  canUngroup: boolean;
  text: TextInfo | null;
}

export interface LayerItem {
  id: string;
  name: string;
  kind: ObjectKind;
  visible: boolean;
  locked: boolean;
  selected: boolean;
}

export type ShapeCategory = 'basic' | 'arrows' | 'decorative' | 'advanced';

export type ShapeKind = 'rect' | 'rounded' | 'square' | 'circle' | 'ellipse' | 'triangle' | 'line' | 'path';

export interface ShapeDef {
  id: string;
  name: string;
  category: ShapeCategory;
  kind: ShapeKind;
  /** SVG path in a 100x100 box. Used for previews and for path-based shapes. */
  path: string;
  /** Open / line-like shapes: stroked only, not filled. */
  outline?: boolean;
}

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributeMode = 'horizontal' | 'vertical';

export interface StyleChange {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number; // 0..100
  rx?: number;
  lineStyle?: LineStyle;
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: TextAlign;
  charSpacing?: number;
  content?: string;
}

export interface TransformChange {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  angle?: number;
}

export interface ExportOptions {
  format: ExportFormat;
  name: string;
  scale: number;
  quality: number; // 0..1 (jpg)
  transparent: boolean;
  background: string;
}

export type ModalId = 'export' | 'canvasSize' | 'newProject' | 'clear' | 'shortcuts' | null;
export type MobileSheet = 'properties' | 'layers' | 'more' | 'shapes' | 'menu' | null;
