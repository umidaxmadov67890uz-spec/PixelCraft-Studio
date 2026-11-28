import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Folder, GripVertical, Image as ImageIcon, Lock, MoveUpRight, Pencil, Shapes, Slash, Trash2, Type, Unlock, Layers as LayersIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { engine } from '../../engine/CanvasEngine';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { useEditorStore } from '../../store/editorStore';
import type { LayerItem, ObjectKind } from '../../types';
import styles from './LayersPanel.module.css';

const KIND_ICON: Record<ObjectKind, LucideIcon> = {
  shape: Shapes,
  text: Type,
  stroke: Pencil,
  line: Slash,
  arrow: MoveUpRight,
  image: ImageIcon,
  group: Folder,
};

function LayerRow({
  item,
  index,
  count,
  prevId,
  nextId,
  dragId,
  setDragId,
  mobile,
}: {
  item: LayerItem;
  index: number;
  count: number;
  prevId?: string;
  nextId?: string;
  dragId: string | null;
  setDragId: (id: string | null) => void;
  mobile: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [over, setOver] = useState(false);
  const Icon = KIND_ICON[item.kind];
  const inputRef = useRef<HTMLInputElement>(null);

  const finish = (save: boolean) => {
    const v = inputRef.current?.value ?? '';
    setEditing(false);
    if (save) engine.renameLayer(item.id, v);
  };

  return (
    <li
      className={`${styles.row} ${item.selected ? styles.selected : ''} ${!item.visible ? styles.hidden : ''} ${over && dragId !== item.id ? styles.over : ''} ${dragId === item.id ? styles.dragging : ''}`}
      draggable={!mobile && !editing}
      onDragStart={(e) => {
        setDragId(item.id);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.id);
      }}
      onDragEnd={() => {
        setDragId(null);
        setOver(false);
      }}
      onDragOver={(e) => {
        if (!dragId) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (dragId && dragId !== item.id) engine.reorderLayer(dragId, item.id);
        setDragId(null);
      }}
      onClick={(e) => engine.selectById(item.id, e.shiftKey || e.ctrlKey || e.metaKey)}
      aria-selected={item.selected}
    >
      {!mobile && <GripVertical size={14} className={styles.grip} />}
      <span className={styles.icon}>
        <Icon size={16} />
      </span>
      {editing ? (
        <input
          ref={inputRef}
          className={`input ${styles.rename}`}
          defaultValue={item.name}
          autoFocus
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.stopPropagation()}
          onBlur={() => finish(true)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') finish(true);
            if (e.key === 'Escape') finish(false);
          }}
        />
      ) : (
        <span className={styles.name} onDoubleClick={() => setEditing(true)} title="Double-click to rename">
          {item.name}
        </span>
      )}
      <span className={styles.btns} onClick={(e) => e.stopPropagation()}>
        {mobile && (
          <>
            <button className="icon-btn sm" disabled={index === 0} onClick={() => prevId && engine.reorderLayer(item.id, prevId)} aria-label="Move up">
              <ChevronUp size={16} />
            </button>
            <button className="icon-btn sm" disabled={index === count - 1} onClick={() => nextId && engine.reorderLayer(item.id, nextId)} aria-label="Move down">
              <ChevronDown size={16} />
            </button>
          </>
        )}
        <button
          className="icon-btn sm"
          onClick={() => engine.toggleVisibleById(item.id)}
          aria-label={item.visible ? 'Hide layer' : 'Show layer'}
          title={item.visible ? 'Hide' : 'Show'}
        >
          {item.visible ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>
        <button
          className="icon-btn sm"
          data-active={item.locked}
          onClick={() => engine.toggleLockById(item.id)}
          aria-label={item.locked ? 'Unlock layer' : 'Lock layer'}
          title={item.locked ? 'Unlock' : 'Lock'}
        >
          {item.locked ? <Lock size={15} /> : <Unlock size={15} />}
        </button>
        <button className="icon-btn sm danger" onClick={() => engine.deleteById(item.id)} aria-label="Delete layer" title="Delete">
          <Trash2 size={15} />
        </button>
      </span>
    </li>
  );
}

export function LayersPanel() {
  const layers = useEditorStore((s) => s.layers);
  const mobile = useIsMobile();
  const [dragId, setDragId] = useState<string | null>(null);

  if (layers.length === 0) {
    return (
      <div className={styles.empty}>
        <LayersIcon size={28} />
        <strong>No layers yet</strong>
        <span>Draw, add a shape or type some text — it will show up here.</span>
      </div>
    );
  }

  return (
    <ul className={styles.list} aria-label="Layers">
      {layers.map((l, i) => (
        <LayerRow
          key={l.id}
          item={l}
          index={i}
          count={layers.length}
          prevId={layers[i - 1]?.id}
          nextId={layers[i + 1]?.id}
          dragId={dragId}
          setDragId={setDragId}
          mobile={mobile}
        />
      ))}
    </ul>
  );
}
