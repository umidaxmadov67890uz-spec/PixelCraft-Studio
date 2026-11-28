import { useState } from 'react';
import { CANVAS_PRESETS } from '../../constants/config';
import { SHORTCUTS } from '../../constants/tools';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import { ExportModal } from '../ExportModal/ExportModal';
import { Modal } from '../ui/Modal';
import { NumberInput } from '../ui/NumberInput';
import styles from './Modals.module.css';

function PresetGrid({ width, height, onPick }: { width: number; height: number; onPick: (w: number, h: number) => void }) {
  return (
    <div className={styles.presets}>
      {CANVAS_PRESETS.map((p) => (
        <button
          key={p.label}
          className={`${styles.preset} ${p.width === width && p.height === height ? styles.on : ''}`}
          onClick={() => onPick(p.width, p.height)}
        >
          <strong>{p.label}</strong>
          <span>
            {p.width} × {p.height}
          </span>
        </button>
      ))}
    </div>
  );
}

function CanvasSizeModal({ onClose }: { onClose: () => void }) {
  const cw = useEditorStore((s) => s.canvasWidth);
  const ch = useEditorStore((s) => s.canvasHeight);
  const [w, setW] = useState(cw);
  const [h, setH] = useState(ch);

  return (
    <Modal
      open
      title="Canvas size"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary"
            onClick={() => {
              engine.setCanvasSize(w, h);
              onClose();
            }}
          >
            Apply
          </button>
        </>
      }
    >
      <div className={styles.stack}>
        <PresetGrid width={w} height={h} onPick={(pw, ph) => (setW(pw), setH(ph))} />
        <div className={styles.two}>
          <NumberInput label="W" suffix="px" value={w} min={16} max={8000} onChange={setW} />
          <NumberInput label="H" suffix="px" value={h} min={16} max={8000} onChange={setH} />
        </div>
        <p className={styles.note}>Existing objects keep their position. Size range: 16 – 8000 px.</p>
      </div>
    </Modal>
  );
}

function NewProjectModal({ onClose }: { onClose: () => void }) {
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  return (
    <Modal
      open
      title="New project"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary"
            onClick={() => {
              void engine.newProject(w, h, '#FFFFFF');
              onClose();
            }}
          >
            Create
          </button>
        </>
      }
    >
      <div className={styles.stack}>
        <p className={styles.note}>The current project will be replaced. This cannot be undone.</p>
        <PresetGrid width={w} height={h} onPick={(pw, ph) => (setW(pw), setH(ph))} />
        <div className={styles.two}>
          <NumberInput label="W" suffix="px" value={w} min={16} max={8000} onChange={setW} />
          <NumberInput label="H" suffix="px" value={h} min={16} max={8000} onChange={setH} />
        </div>
      </div>
    </Modal>
  );
}

function ClearModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      open
      title="Clear canvas"
      onClose={onClose}
      width={400}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn danger"
            onClick={() => {
              void engine.clearCanvas();
              onClose();
            }}
          >
            Clear canvas
          </button>
        </>
      }
    >
      <p className={styles.note}>Every object on the canvas will be removed. You can still undo this with Ctrl + Z.</p>
    </Modal>
  );
}

function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal open title="Keyboard shortcuts" onClose={onClose} width={460}>
      <div className={styles.keys}>
        {SHORTCUTS.map((s) => (
          <div key={s.keys + s.action} className={styles.keyRow}>
            <span>{s.action}</span>
            <kbd>{s.keys}</kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
}

/** Renders whichever modal is currently open. */
export function ModalHost() {
  const modal = useEditorStore((s) => s.modal);
  const openModal = useEditorStore((s) => s.openModal);
  const close = () => openModal(null);
  switch (modal) {
    case 'export':
      return <ExportModal onClose={close} />;
    case 'canvasSize':
      return <CanvasSizeModal onClose={close} />;
    case 'newProject':
      return <NewProjectModal onClose={close} />;
    case 'clear':
      return <ClearModal onClose={close} />;
    case 'shortcuts':
      return <ShortcutsModal onClose={close} />;
    default:
      return null;
  }
}
