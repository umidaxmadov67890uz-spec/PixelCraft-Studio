import { useRef, useState } from 'react';
import { Download, Maximize, Minus, Plus, Redo2, Settings, Undo2, ChevronDown, Check } from 'lucide-react';
import { ZOOM_PRESETS } from '../../constants/config';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import { SettingsMenu } from '../Settings/SettingsMenu';
import { Tooltip } from '../Tooltip/Tooltip';
import { Popover } from '../ui/Popover';
import styles from './Header.module.css';

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="PixelCraft">
      <rect width="64" height="64" rx="16" fill="#6366F1" />
      <path
        d="M18 44c4-14 10-22 18-24 6-1 10 3 8 9-2 7-12 10-17 8"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="44" cy="19" r="4" fill="#06B6D4" />
    </svg>
  );
}

export function SaveStatus() {
  const status = useEditorStore((s) => s.saveStatus);
  return (
    <span className={`${styles.status} ${status === 'saving' ? styles.saving : ''}`} role="status" aria-live="polite">
      <i />
      {status === 'saving' ? 'Saving…' : 'Saved'}
    </span>
  );
}

export function ProjectName({ className }: { className?: string }) {
  const name = useEditorStore((s) => s.projectName);
  const setName = useEditorStore((s) => s.setProjectName);
  return (
    <input
      className={`${styles.name} ${className ?? ''}`}
      value={name}
      maxLength={60}
      spellCheck={false}
      aria-label="Project name"
      onChange={(e) => setName(e.target.value)}
      onBlur={() => {
        if (!name.trim()) setName('Untitled Project');
        engine.nameChanged();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'Escape') (e.target as HTMLInputElement).blur();
        e.stopPropagation();
      }}
    />
  );
}

/** Top Toolbar (64px). */
export function Header() {
  const zoom = useEditorStore((s) => s.zoom);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const openModal = useEditorStore((s) => s.openModal);
  const zoomRef = useRef<HTMLButtonElement>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const pct = Math.round(zoom * 100);

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <Logo />
        <span className={styles.brandName}>PixelCraft</span>
      </div>

      <div className={styles.sep} />

      <ProjectName />
      <SaveStatus />

      <div className={styles.spacer} />

      <div className={styles.group}>
        <Tooltip label="Undo" shortcut="Ctrl+Z">
          <button className="icon-btn" disabled={!canUndo} onClick={() => void engine.undo()} aria-label="Undo">
            <Undo2 size={19} />
          </button>
        </Tooltip>
        <Tooltip label="Redo" shortcut="Ctrl+Shift+Z">
          <button className="icon-btn" disabled={!canRedo} onClick={() => void engine.redo()} aria-label="Redo">
            <Redo2 size={19} />
          </button>
        </Tooltip>
      </div>

      <div className={styles.sep} />

      <div className={styles.group}>
        <Tooltip label="Zoom out" shortcut="-">
          <button className="icon-btn" onClick={() => engine.zoomOut()} disabled={zoom <= 0.101} aria-label="Zoom out">
            <Minus size={18} />
          </button>
        </Tooltip>
        <button
          ref={zoomRef}
          className={`${styles.zoom} ${zoomOpen ? styles.zoomOpen : ''}`}
          onClick={() => setZoomOpen((o) => !o)}
          aria-label={`Zoom ${pct}%`}
          aria-haspopup="menu"
        >
          {pct}%
          <ChevronDown size={14} />
        </button>
        <Tooltip label="Zoom in" shortcut="+">
          <button className="icon-btn" onClick={() => engine.zoomIn()} disabled={zoom >= 4.999} aria-label="Zoom in">
            <Plus size={18} />
          </button>
        </Tooltip>
        <Tooltip label="Zoom to 100%" shortcut="0">
          <button className={styles.hundred} onClick={() => engine.zoom100()} aria-label="Zoom to 100%">
            100%
          </button>
        </Tooltip>
      </div>

      <div className={styles.sep} />

      <Tooltip label="Settings">
        <button
          ref={settingsRef}
          className="icon-btn"
          data-active={settingsOpen}
          onClick={() => setSettingsOpen((o) => !o)}
          aria-label="Settings"
          aria-haspopup="menu"
        >
          <Settings size={19} />
        </button>
      </Tooltip>

      <button className="btn primary" onClick={() => openModal('export')}>
        <Download size={16} /> Export
      </button>

      <Popover open={zoomOpen} onClose={() => setZoomOpen(false)} anchorRef={zoomRef} placement="bottom-start" offset={8}>
        <div className={styles.menu} role="menu">
          {ZOOM_PRESETS.map((z) => (
            <button
              key={z}
              role="menuitem"
              className={styles.menuItem}
              onClick={() => {
                engine.zoomToCenter(z);
                setZoomOpen(false);
              }}
            >
              <span>{Math.round(z * 100)}%</span>
              {Math.abs(zoom - z) < 0.005 && <Check size={15} />}
            </button>
          ))}
          <div className="divider" />
          <button
            role="menuitem"
            className={styles.menuItem}
            onClick={() => {
              engine.fit();
              setZoomOpen(false);
            }}
          >
            <span>Fit to Screen</span>
            <Maximize size={15} />
          </button>
        </div>
      </Popover>

      <Popover
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        anchorRef={settingsRef}
        placement="bottom-end"
        offset={8}
      >
        <SettingsMenu onDone={() => setSettingsOpen(false)} />
      </Popover>
    </header>
  );
}
