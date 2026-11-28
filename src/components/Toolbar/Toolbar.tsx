import { useRef } from 'react';
import { TOOLS } from '../../constants/tools';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import type { ToolId } from '../../types';
import { ShapeLibrary } from '../ShapeLibrary/ShapeLibrary';
import { Tooltip } from '../Tooltip/Tooltip';
import { Popover } from '../ui/Popover';
import styles from './Toolbar.module.css';

/** Left Tools Sidebar (72px). */
export function Toolbar() {
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const shapesRef = useRef<HTMLButtonElement>(null);

  const onTool = (id: ToolId) => {
    if (id === 'image') {
      engine.openImagePicker();
      return;
    }
    setTool(id === 'shapes' && tool === 'shapes' ? 'select' : id);
  };

  return (
    <nav className={styles.toolbar} aria-label="Tools">
      {TOOLS.map((t) => {
        const Icon = t.icon;
        const active = tool === t.id;
        return (
          <Tooltip key={t.id} label={t.label} shortcut={t.shortcut} side="right">
            <button
              ref={t.id === 'shapes' ? shapesRef : undefined}
              className={`${styles.tool} ${active ? styles.active : ''}`}
              onClick={() => onTool(t.id)}
              aria-label={t.label}
              aria-pressed={active}
            >
              <Icon size={21} strokeWidth={active ? 2.2 : 1.9} />
            </button>
          </Tooltip>
        );
      })}

      <Popover
        open={tool === 'shapes'}
        onClose={() => useEditorStore.getState().tool === 'shapes' && setTool('select')}
        anchorRef={shapesRef}
        placement="right-start"
        offset={14}
      >
        <ShapeLibrary onPick={(id) => engine.addShape(id)} />
      </Popover>
    </nav>
  );
}
