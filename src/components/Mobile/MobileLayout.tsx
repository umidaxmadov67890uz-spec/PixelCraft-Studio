import { useState } from 'react';
import {
  Copy,
  Download,
  Eraser,
  Hand,
  ImagePlus,
  Layers,
  Maximize,
  MoreHorizontal,
  MousePointer2,
  Move,
  MoveUpRight,
  Pencil,
  Redo2,
  Settings2,
  Shapes,
  SlidersHorizontal,
  Slash,
  Trash2,
  Type,
  Undo2,
  Menu,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import type { ToolId } from '../../types';
import { CanvasWorkspace } from '../Canvas/CanvasWorkspace';
import { Logo, ProjectName, SaveStatus } from '../Header/Header';
import { LayersPanel } from '../LayersPanel/LayersPanel';
import { PropertiesPanel } from '../PropertiesPanel/PropertiesPanel';
import { SettingsMenu } from '../Settings/SettingsMenu';
import { ShapeLibrary } from '../ShapeLibrary/ShapeLibrary';
import { BottomSheet } from '../BottomSheet/BottomSheet';
import styles from './Mobile.module.css';

const MAIN_TOOLS: { id: ToolId | 'more'; label: string; icon: LucideIcon }[] = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'draw', label: 'Brush', icon: Pencil },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'shapes', label: 'Shapes', icon: Shapes },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

function MobileHeader() {
  const canUndo = useEditorStore((s) => s.canUndo);
  const setSheet = useEditorStore((s) => s.setMobileSheet);
  const openModal = useEditorStore((s) => s.openModal);
  return (
    <header className={styles.header}>
      <button className="icon-btn" onClick={() => setSheet('menu')} aria-label="Menu">
        <Menu size={21} />
      </button>
      <Logo size={26} />
      <div className={styles.title}>
        <ProjectName className={styles.nameInput} />
        <SaveStatus />
      </div>
      <button className="icon-btn" disabled={!canUndo} onClick={() => void engine.undo()} aria-label="Undo">
        <Undo2 size={20} />
      </button>
      <button className={`btn primary ${styles.exportBtn}`} onClick={() => openModal('export')} aria-label="Export">
        <Download size={16} /> Export
      </button>
    </header>
  );
}

function ContextBar() {
  const tool = useEditorStore((s) => s.tool);
  const sel = useEditorStore((s) => s.selection);
  const sheet = useEditorStore((s) => s.mobileSheet);
  const setSheet = useEditorStore((s) => s.setMobileSheet);
  if (sheet) return null;

  if (tool === 'draw' || tool === 'eraser') {
    return (
      <div className={styles.context}>
        <button className={styles.pill} onClick={() => setSheet('properties')}>
          <SlidersHorizontal size={16} /> {tool === 'draw' ? 'Brush settings' : 'Eraser size'}
        </button>
      </div>
    );
  }
  if (sel) {
    return (
      <div className={styles.context}>
        <button className={styles.pill} onClick={() => setSheet('properties')}>
          <SlidersHorizontal size={16} /> Properties
        </button>
        <button className={styles.pillIcon} onClick={() => void engine.duplicate()} aria-label="Duplicate">
          <Copy size={17} />
        </button>
        <button className={`${styles.pillIcon} ${styles.danger}`} onClick={() => engine.deleteSelected()} aria-label="Delete">
          <Trash2 size={17} />
        </button>
      </div>
    );
  }
  return null;
}

function BottomToolbar() {
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const sheet = useEditorStore((s) => s.mobileSheet);
  const setSheet = useEditorStore((s) => s.setMobileSheet);

  const press = (id: ToolId | 'more') => {
    if (id === 'more') return setSheet('more');
    if (id === 'shapes') return setSheet('shapes');
    if (tool === id && (id === 'draw' || id === 'eraser')) return setSheet('properties');
    setTool(id);
  };

  return (
    <nav className={styles.toolbar} aria-label="Tools">
      {MAIN_TOOLS.map((t) => {
        const Icon = t.icon;
        const active = t.id === 'more' ? sheet === 'more' : t.id === 'shapes' ? sheet === 'shapes' : tool === t.id;
        return (
          <button key={t.id} className={`${styles.tool} ${active ? styles.active : ''}`} onClick={() => press(t.id)} aria-label={t.label} aria-pressed={active}>
            <Icon size={22} strokeWidth={active ? 2.2 : 1.9} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Tile({ icon: Icon, label, onClick, active }: { icon: LucideIcon; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button className={`${styles.tile} ${active ? styles.tileOn : ''}`} onClick={onClick}>
      <Icon size={22} />
      <span>{label}</span>
    </button>
  );
}

function MoreSheet() {
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const setSheet = useEditorStore((s) => s.setMobileSheet);
  const canRedo = useEditorStore((s) => s.canRedo);
  const pick = (t: ToolId) => {
    setTool(t);
    setSheet(null);
  };
  return (
    <div className={styles.tiles}>
      <Tile icon={Move} label="Move" active={tool === 'move'} onClick={() => pick('move')} />
      <Tile icon={Slash} label="Line" active={tool === 'line'} onClick={() => pick('line')} />
      <Tile icon={MoveUpRight} label="Arrow" active={tool === 'arrow'} onClick={() => pick('arrow')} />
      <Tile icon={Hand} label="Hand" active={tool === 'hand'} onClick={() => pick('hand')} />
      <Tile
        icon={ImagePlus}
        label="Image"
        onClick={() => {
          setSheet(null);
          engine.openImagePicker();
        }}
      />
      <Tile icon={Layers} label="Layers" onClick={() => setSheet('layers')} />
      <Tile icon={SlidersHorizontal} label="Properties" onClick={() => setSheet('properties')} />
      <Tile
        icon={Redo2}
        label="Redo"
        onClick={() => {
          if (canRedo) void engine.redo();
        }}
      />
      <Tile icon={ZoomIn} label="Zoom in" onClick={() => engine.zoomIn()} />
      <Tile icon={ZoomOut} label="Zoom out" onClick={() => engine.zoomOut()} />
      <Tile
        icon={Maximize}
        label="Fit screen"
        onClick={() => {
          engine.fit();
          setSheet(null);
        }}
      />
      <Tile icon={Settings2} label="Project" onClick={() => setSheet('menu')} />
    </div>
  );
}

function Sheets() {
  const sheet = useEditorStore((s) => s.mobileSheet);
  const setSheet = useEditorStore((s) => s.setMobileSheet);
  const close = () => setSheet(null);
  const [lastSheet, setLast] = useState<string | null>(null);
  if (sheet && sheet !== lastSheet) setLast(sheet);
  const show = sheet ?? lastSheet;

  return (
    <>
      <BottomSheet open={sheet === 'shapes'} onClose={close} title="Shapes" maxHeight="72dvh">
        <ShapeLibrary
          onPick={(id) => {
            engine.addShape(id);
            close();
          }}
        />
      </BottomSheet>
      <BottomSheet open={sheet === 'properties'} onClose={close} title="Properties" maxHeight="70dvh" light>
        {show === 'properties' && <PropertiesPanel />}
      </BottomSheet>
      <BottomSheet open={sheet === 'layers'} onClose={close} title="Layers" maxHeight="70dvh">
        {show === 'layers' && <LayersPanel />}
      </BottomSheet>
      <BottomSheet open={sheet === 'more'} onClose={close} title="More tools" maxHeight="60dvh">
        <MoreSheet />
      </BottomSheet>
      <BottomSheet open={sheet === 'menu'} onClose={close} title="Project" maxHeight="80dvh">
        <SettingsMenu onDone={close} />
      </BottomSheet>
    </>
  );
}

/** Dedicated phone layout: compact header, full-screen canvas, floating bottom toolbar, bottom sheets. */
export function MobileLayout() {
  return (
    <div className={styles.app}>
      <MobileHeader />
      <main className={styles.canvasArea}>
        <CanvasWorkspace />
        <ContextBar />
        <BottomToolbar />
      </main>
      <Sheets />
    </div>
  );
}
