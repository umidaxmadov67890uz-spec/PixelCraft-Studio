import type { LucideIcon } from 'lucide-react';
import { Eraser, Hand, ImagePlus, MousePointer2, Move, Pencil, Shapes, Slash, Type, MoveUpRight } from 'lucide-react';
import type { ToolId } from '../types';

export interface ToolDef {
  id: ToolId;
  label: string;
  shortcut?: string;
  icon: LucideIcon;
}

export const TOOLS: ToolDef[] = [
  { id: 'select', label: 'Select Tool', shortcut: 'V', icon: MousePointer2 },
  { id: 'move', label: 'Move Tool', shortcut: 'M', icon: Move },
  { id: 'draw', label: 'Free Draw', shortcut: 'B', icon: Pencil },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', icon: Eraser },
  { id: 'text', label: 'Text Tool', shortcut: 'T', icon: Type },
  { id: 'shapes', label: 'Shapes Tool', shortcut: 'U', icon: Shapes },
  { id: 'line', label: 'Line Tool', shortcut: 'L', icon: Slash },
  { id: 'arrow', label: 'Arrow Tool', shortcut: 'A', icon: MoveUpRight },
  { id: 'image', label: 'Image Tool', shortcut: 'I', icon: ImagePlus },
  { id: 'hand', label: 'Hand Tool', shortcut: 'H', icon: Hand },
];

export const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'V', action: 'Select Tool' },
  { keys: 'M', action: 'Move Tool' },
  { keys: 'B', action: 'Brush Tool' },
  { keys: 'E', action: 'Eraser' },
  { keys: 'T', action: 'Text Tool' },
  { keys: 'U', action: 'Shapes Tool' },
  { keys: 'L', action: 'Line Tool' },
  { keys: 'A', action: 'Arrow Tool' },
  { keys: 'I', action: 'Insert image' },
  { keys: 'H', action: 'Hand Tool' },
  { keys: 'Ctrl + Z', action: 'Undo' },
  { keys: 'Ctrl + Shift + Z', action: 'Redo' },
  { keys: 'Ctrl + C', action: 'Copy' },
  { keys: 'Ctrl + V', action: 'Paste' },
  { keys: 'Ctrl + D', action: 'Duplicate' },
  { keys: 'Delete', action: 'Delete object' },
  { keys: 'Ctrl + A', action: 'Select all' },
  { keys: 'Ctrl + S', action: 'Save' },
  { keys: 'Ctrl + G', action: 'Group' },
  { keys: 'Ctrl + Shift + G', action: 'Ungroup' },
  { keys: '+', action: 'Zoom in' },
  { keys: '-', action: 'Zoom out' },
  { keys: '0', action: 'Zoom 100%' },
  { keys: 'Space + Drag', action: 'Pan canvas' },
  { keys: 'Ctrl + Wheel', action: 'Zoom at cursor' },
  { keys: 'Arrow keys', action: 'Nudge selection (Shift = 10px)' },
  { keys: 'Esc', action: 'Deselect / back to Select' },
];
