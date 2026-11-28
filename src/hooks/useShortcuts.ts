import { useEffect } from 'react';
import { engine } from '../engine/CanvasEngine';
import { useEditorStore } from '../store/editorStore';
import type { ToolId } from '../types';

const S = () => useEditorStore.getState();

function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['range', 'checkbox', 'radio', 'button'].includes(type);
  }
  return false;
}

const TOOL_KEYS: Record<string, ToolId> = {
  v: 'select',
  m: 'move',
  b: 'draw',
  e: 'eraser',
  t: 'text',
  u: 'shapes',
  l: 'line',
  a: 'arrow',
  h: 'hand',
};

/** Global keyboard shortcuts. Never fires while typing in an input or editing canvas text. */
export function useShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key;
      const k = key.toLowerCase();
      const typing = isTypingTarget(e.target) || engine.isEditingText();

      if (typing) {
        if (mod && k === 's') {
          e.preventDefault();
          void engine.forceSave();
        } else if (key === 'Escape' && engine.isEditingText()) {
          engine.escape();
        }
        return;
      }
      if (S().modal) return;

      if (mod) {
        switch (k) {
          case 'z':
            e.preventDefault();
            void (e.shiftKey ? engine.redo() : engine.undo());
            break;
          case 'y':
            e.preventDefault();
            void engine.redo();
            break;
          case 'c':
            if (engine.hasSelection()) {
              e.preventDefault();
              void engine.copy();
            }
            break;
          case 'x':
            if (engine.hasSelection()) {
              e.preventDefault();
              void engine.copy().then(() => engine.deleteSelected());
            }
            break;
          case 'd':
            e.preventDefault();
            void engine.duplicate();
            break;
          case 'a':
            e.preventDefault();
            engine.selectAll();
            break;
          case 's':
            e.preventDefault();
            void engine.forceSave();
            break;
          case 'g':
            e.preventDefault();
            if (e.shiftKey) engine.ungroup();
            else engine.group();
            break;
          case '=':
          case '+':
            e.preventDefault();
            engine.zoomIn();
            break;
          case '-':
            e.preventDefault();
            engine.zoomOut();
            break;
          case '0':
            e.preventDefault();
            engine.zoom100();
            break;
          default:
            break;
        }
        return;
      }

      if (e.altKey) return;

      if (key === ' ') {
        e.preventDefault();
        if (!e.repeat) engine.setSpace(true);
        return;
      }

      switch (key) {
        case 'Delete':
        case 'Backspace':
          if (engine.hasSelection()) {
            e.preventDefault();
            engine.deleteSelected();
          }
          return;
        case 'Escape':
          engine.escape();
          return;
        case '+':
        case '=':
          engine.zoomIn();
          return;
        case '-':
        case '_':
          engine.zoomOut();
          return;
        case '0':
          engine.zoom100();
          return;
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'ArrowUp':
        case 'ArrowDown': {
          if (!engine.hasSelection()) return;
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          engine.nudge(
            key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0,
            key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0,
          );
          return;
        }
        default:
          break;
      }

      if (k === 'i') {
        engine.openImagePicker();
        return;
      }
      const tool = TOOL_KEYS[k];
      if (tool) {
        const cur = S().tool;
        S().setTool(tool === 'shapes' && cur === 'shapes' ? 'select' : tool);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        engine.setSpace(false);
        if (!isTypingTarget(e.target)) e.preventDefault();
      }
    };
    const onBlur = () => engine.setSpace(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
