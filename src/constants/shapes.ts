import type { ShapeCategory, ShapeDef } from '../types';
import { flowerPath, polygonPath, spiralPath, starPath, sunPath, circlePath } from '../utils/geometry';

export const SHAPE_CATEGORIES: { id: ShapeCategory; title: string }[] = [
  { id: 'basic', title: 'Basic Shapes' },
  { id: 'arrows', title: 'Arrows & Lines' },
  { id: 'decorative', title: 'Stars & Decorative' },
  { id: 'advanced', title: 'Advanced Shapes' },
];

export const SHAPES: ShapeDef[] = [
  // ---- Basic ----
  { id: 'rectangle', name: 'Rectangle', category: 'basic', kind: 'rect', path: 'M 4 18 H 96 V 82 H 4 Z' },
  { id: 'rounded-rectangle', name: 'Rounded Rectangle', category: 'basic', kind: 'rounded', path: 'M 24 18 H 76 Q 96 18 96 38 V 62 Q 96 82 76 82 H 24 Q 4 82 4 62 V 38 Q 4 18 24 18 Z' },
  { id: 'square', name: 'Square', category: 'basic', kind: 'square', path: 'M 10 10 H 90 V 90 H 10 Z' },
  { id: 'circle', name: 'Circle', category: 'basic', kind: 'circle', path: circlePath(50, 50, 45) },
  { id: 'ellipse', name: 'Ellipse', category: 'basic', kind: 'ellipse', path: 'M 4 50 A 46 32 0 1 1 96 50 A 46 32 0 1 1 4 50 Z' },
  { id: 'triangle', name: 'Triangle', category: 'basic', kind: 'triangle', path: 'M 50 8 L 94 90 L 6 90 Z' },
  { id: 'right-triangle', name: 'Right Triangle', category: 'basic', kind: 'path', path: 'M 0 0 L 0 100 L 100 100 Z' },
  { id: 'diamond', name: 'Diamond', category: 'basic', kind: 'path', path: 'M 50 0 L 100 50 L 50 100 L 0 50 Z' },
  { id: 'pentagon', name: 'Pentagon', category: 'basic', kind: 'path', path: polygonPath(5) },
  { id: 'hexagon', name: 'Hexagon', category: 'basic', kind: 'path', path: polygonPath(6, 0) },
  { id: 'octagon', name: 'Octagon', category: 'basic', kind: 'path', path: polygonPath(8, -22.5) },
  { id: 'trapezoid', name: 'Trapezoid', category: 'basic', kind: 'path', path: 'M 20 0 L 80 0 L 100 100 L 0 100 Z' },

  // ---- Arrows & lines ----
  { id: 'straight-line', name: 'Straight Line', category: 'arrows', kind: 'line', path: 'M 6 94 L 94 6', outline: true },
  { id: 'arrow-right', name: 'Arrow Right', category: 'arrows', kind: 'path', path: 'M 0 35 L 60 35 L 60 10 L 100 50 L 60 90 L 60 65 L 0 65 Z' },
  { id: 'arrow-left', name: 'Arrow Left', category: 'arrows', kind: 'path', path: 'M 100 35 L 40 35 L 40 10 L 0 50 L 40 90 L 40 65 L 100 65 Z' },
  { id: 'arrow-up', name: 'Arrow Up', category: 'arrows', kind: 'path', path: 'M 35 100 L 35 40 L 10 40 L 50 0 L 90 40 L 65 40 L 65 100 Z' },
  { id: 'arrow-down', name: 'Arrow Down', category: 'arrows', kind: 'path', path: 'M 35 0 L 35 60 L 10 60 L 50 100 L 90 60 L 65 60 L 65 0 Z' },
  { id: 'double-arrow', name: 'Double Arrow', category: 'arrows', kind: 'path', path: 'M 0 50 L 28 15 L 28 38 L 72 38 L 72 15 L 100 50 L 72 85 L 72 62 L 28 62 L 28 85 Z' },
  { id: 'curved-arrow', name: 'Curved Arrow', category: 'arrows', kind: 'path', path: 'M 6 96 C 6 50 36 28 66 28 L 66 8 L 98 38 L 66 68 L 66 48 C 46 48 30 62 30 96 Z' },
  { id: 'chevron', name: 'Chevron', category: 'arrows', kind: 'path', path: 'M 0 0 L 60 0 L 100 50 L 60 100 L 0 100 L 40 50 Z' },

  // ---- Stars & decorative ----
  { id: 'star-5', name: 'Five-point Star', category: 'decorative', kind: 'path', path: starPath(5, 0.4) },
  { id: 'star-6', name: 'Six-point Star', category: 'decorative', kind: 'path', path: starPath(6, 0.55) },
  { id: 'star-8', name: 'Eight-point Star', category: 'decorative', kind: 'path', path: starPath(8, 0.62) },
  { id: 'heart', name: 'Heart', category: 'decorative', kind: 'path', path: 'M 50 92 C 10 62 0 42 0 26 C 0 10 12 0 27 0 C 38 0 46 6 50 14 C 54 6 62 0 73 0 C 88 0 100 10 100 26 C 100 42 90 62 50 92 Z' },
  { id: 'lightning', name: 'Lightning Bolt', category: 'decorative', kind: 'path', path: 'M 60 0 L 15 55 L 45 55 L 35 100 L 85 38 L 55 38 L 70 0 Z' },
  { id: 'moon', name: 'Moon', category: 'decorative', kind: 'path', path: 'M 60 5 C 25 10 5 35 5 55 C 5 80 28 98 55 98 C 72 98 88 90 96 78 C 70 84 40 70 40 45 C 40 28 48 14 60 5 Z' },
  { id: 'sun', name: 'Sun', category: 'decorative', kind: 'path', path: sunPath() },
  { id: 'cloud', name: 'Cloud', category: 'decorative', kind: 'path', path: 'M 25 80 C 8 80 0 68 0 58 C 0 46 10 38 22 38 C 22 20 38 8 55 8 C 70 8 82 18 85 32 C 95 32 100 44 100 55 C 100 70 90 80 78 80 Z' },
  { id: 'speech-bubble', name: 'Speech Bubble', category: 'decorative', kind: 'path', path: 'M 14 5 H 86 Q 100 5 100 19 V 58 Q 100 72 86 72 H 50 L 28 95 L 30 72 H 14 Q 0 72 0 58 V 19 Q 0 5 14 5 Z' },
  { id: 'thought-bubble', name: 'Thought Bubble', category: 'decorative', kind: 'path', path: `M 25 58 C 10 58 3 47 3 38 C 3 27 12 20 22 20 C 24 8 36 0 50 0 C 62 0 72 6 76 16 C 90 16 98 26 98 38 C 98 50 90 58 78 58 Z ${circlePath(24, 76, 7)} ${circlePath(11, 92, 4.5)}` },

  // ---- Advanced ----
  { id: 'cross', name: 'Cross', category: 'advanced', kind: 'path', path: 'M 20 0 L 50 30 L 80 0 L 100 20 L 70 50 L 100 80 L 80 100 L 50 70 L 20 100 L 0 80 L 30 50 L 0 20 Z' },
  { id: 'plus', name: 'Plus', category: 'advanced', kind: 'path', path: 'M 35 0 H 65 V 35 H 100 V 65 H 65 V 100 H 35 V 65 H 0 V 35 H 35 Z' },
  { id: 'parallelogram', name: 'Parallelogram', category: 'advanced', kind: 'path', path: 'M 25 0 L 100 0 L 75 100 L 0 100 Z' },
  { id: 'cylinder', name: 'Cylinder', category: 'advanced', kind: 'path', path: 'M 0 15 A 50 15 0 0 1 100 15 V 85 A 50 15 0 0 1 0 85 Z M 100 15 A 50 15 0 0 1 0 15 Z' },
  { id: 'ring', name: 'Ring', category: 'advanced', kind: 'path', path: 'M 50 0 A 50 50 0 1 1 50 100 A 50 50 0 1 1 50 0 Z M 50 22 A 28 28 0 1 0 50 78 A 28 28 0 1 0 50 22 Z' },
  { id: 'arc', name: 'Arc', category: 'advanced', kind: 'path', path: 'M 0 60 A 50 50 0 0 1 100 60 L 78 60 A 28 28 0 0 0 22 60 Z' },
  { id: 'pie', name: 'Pie', category: 'advanced', kind: 'path', path: 'M 50 50 L 50 0 A 50 50 0 1 1 0 50 Z' },
  { id: 'shield', name: 'Shield', category: 'advanced', kind: 'path', path: 'M 50 0 L 95 15 C 95 55 80 82 50 100 C 20 82 5 55 5 15 Z' },
  { id: 'flower', name: 'Flower', category: 'advanced', kind: 'path', path: flowerPath() },
  { id: 'spiral', name: 'Spiral', category: 'advanced', kind: 'path', path: spiralPath(), outline: true },
];

export const SHAPE_BY_ID = new Map(SHAPES.map((s) => [s.id, s]));
