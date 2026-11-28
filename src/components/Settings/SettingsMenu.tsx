import { Eraser, FilePlus2, Keyboard, Ruler, Scaling } from 'lucide-react';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import { ColorField } from '../ColorPicker/ColorField';
import { NumberInput } from '../ui/NumberInput';
import { Switch } from '../ui/Controls';
import styles from './Settings.module.css';

interface Props {
  /** Called after an action that should close the surrounding popover / sheet. */
  onDone?: () => void;
}

/** Project & canvas settings, used in the desktop popover and the mobile menu sheet. */
export function SettingsMenu({ onDone }: Props) {
  const showGrid = useEditorStore((s) => s.showGrid);
  const showRulers = useEditorStore((s) => s.showRulers);
  const gridSize = useEditorStore((s) => s.gridSize);
  const canvasBg = useEditorStore((s) => s.canvasBg);
  const setShowGrid = useEditorStore((s) => s.setShowGrid);
  const setShowRulers = useEditorStore((s) => s.setShowRulers);
  const openModal = useEditorStore((s) => s.openModal);

  const open = (m: Parameters<typeof openModal>[0]) => {
    onDone?.();
    openModal(m);
  };

  return (
    <div className={styles.menu}>
      <div className={styles.group}>
        <label className={styles.row}>
          <span>Show grid</span>
          <Switch checked={showGrid} onChange={setShowGrid} label="Show grid" />
        </label>
        <label className={styles.row}>
          <span>Show rulers</span>
          <Switch checked={showRulers} onChange={setShowRulers} label="Show rulers" />
        </label>
        <div className={styles.row}>
          <span>Grid size</span>
          <NumberInput
            className={styles.num}
            value={gridSize}
            min={4}
            max={400}
            suffix="px"
            onChange={(v) => engine.setGridSize(v)}
            ariaLabel="Grid size"
          />
        </div>
        <ColorField label="Canvas color" value={canvasBg} allowTransparent={false} onChange={(c) => engine.setBackground(c)} />
      </div>

      <div className={styles.group}>
        <button className={styles.item} onClick={() => open('canvasSize')}>
          <Scaling size={17} /> Canvas size…
        </button>
        <button className={styles.item} onClick={() => open('newProject')}>
          <FilePlus2 size={17} /> New project…
        </button>
        <button className={styles.item} onClick={() => open('clear')}>
          <Eraser size={17} /> Clear canvas…
        </button>
        <button className={styles.item} onClick={() => open('shortcuts')}>
          <Keyboard size={17} /> Keyboard shortcuts
        </button>
      </div>

      <p className={styles.hint}>
        <Ruler size={13} /> Your work is saved automatically in this browser.
      </p>
    </div>
  );
}
