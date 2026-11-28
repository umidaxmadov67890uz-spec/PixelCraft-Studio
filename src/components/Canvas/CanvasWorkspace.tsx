import { useEffect, useRef } from 'react';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import { Ruler } from './Ruler';
import styles from './CanvasWorkspace.module.css';

/** Centre of the app: the Fabric.js canvas on top of a white, shadowed artboard. */
export function CanvasWorkspace() {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showRulers = useEditorStore((s) => s.showRulers);
  const ready = useEditorStore((s) => s.ready);
  const tool = useEditorStore((s) => s.tool);

  useEffect(() => {
    const host = hostRef.current;
    const stage = stageRef.current;
    if (!host || !stage) return;
    void engine.init(host, stage);
    return () => engine.destroy();
  }, []);

  // Grid size / visibility changes need the CSS variables refreshed.
  useEffect(() => {
    engine.applyStageVars();
  }, [showGrid]);

  return (
    <div className={`${styles.workspace} ${showRulers ? styles.withRulers : ''}`}>
      {showRulers && <div className={styles.corner} />}
      {showRulers && <Ruler orientation="h" />}
      {showRulers && <Ruler orientation="v" />}
      <div ref={stageRef} className={styles.stage} data-grid={showGrid} data-tool={tool}>
        <div className={styles.page}>
          <div className={styles.grid} />
        </div>
        <div ref={hostRef} className={styles.host} />
        {!ready && <div className={styles.loading}>Loading canvas…</div>}
      </div>
    </div>
  );
}
