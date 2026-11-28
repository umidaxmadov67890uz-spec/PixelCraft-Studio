import { useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { LayersPanel } from '../LayersPanel/LayersPanel';
import { PropertiesPanel } from '../PropertiesPanel/PropertiesPanel';
import styles from './Sidebar.module.css';

/** Right panel (280px): Properties Inspector + Layers with a quick switcher. */
export function Sidebar() {
  const tab = useEditorStore((s) => s.rightTab);
  const setTab = useEditorStore((s) => s.setRightTab);
  const count = useEditorStore((s) => s.layers.length);
  const selectionKey = useEditorStore((s) => (s.selection ? s.selection.ids.join(',') : ''));
  const tool = useEditorStore((s) => s.tool);
  const bodyRef = useRef<HTMLDivElement>(null);

  // A different object / tool starts at the top of the inspector.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [selectionKey, tool, tab]);

  return (
    <aside className={styles.sidebar} aria-label="Inspector">
      <div className={styles.tabs} role="tablist">
        <button role="tab" aria-selected={tab === 'properties'} className={`${styles.tab} ${tab === 'properties' ? styles.on : ''}`} onClick={() => setTab('properties')}>
          Properties
        </button>
        <button role="tab" aria-selected={tab === 'layers'} className={`${styles.tab} ${tab === 'layers' ? styles.on : ''}`} onClick={() => setTab('layers')}>
          Layers
          {count > 0 && <span className={styles.badge}>{count}</span>}
        </button>
      </div>
      <div className={styles.body} role="tabpanel" ref={bodyRef}>
        {tab === 'properties' ? <PropertiesPanel /> : <LayersPanel />}
      </div>
    </aside>
  );
}
