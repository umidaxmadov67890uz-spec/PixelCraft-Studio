import { useEffect, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';
import styles from './Ruler.module.css';

const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

interface Props {
  orientation: 'h' | 'v';
}

export function Ruler({ orientation }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const stageW = useEditorStore((s) => s.stageW);
  const stageH = useEditorStore((s) => s.stageH);
  const horizontal = orientation === 'h';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const thickness = 22;
    const length = horizontal ? stageW : stageH;
    if (length <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round((horizontal ? length : thickness) * dpr);
    el.height = Math.round((horizontal ? thickness : length) * dpr);
    el.style.width = `${horizontal ? length : thickness}px`;
    el.style.height = `${horizontal ? thickness : length}px`;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);

    const offset = horizontal ? panX : panY;
    const major = STEPS.find((s) => s * zoom >= 70) ?? STEPS[STEPS.length - 1];
    const minor = major / 5;
    const startVal = Math.floor(-offset / zoom / minor) * minor;
    const endVal = (length - offset) / zoom;

    ctx.strokeStyle = '#a3aab6';
    ctx.fillStyle = '#777e8b';
    ctx.font = '10px Inter, sans-serif';
    ctx.lineWidth = 1;
    ctx.textBaseline = 'top';

    for (let v = startVal; v <= endVal; v += minor) {
      const pos = Math.round(v * zoom + offset) + 0.5;
      const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
      const len = isMajor ? thickness : 6;
      ctx.beginPath();
      if (horizontal) {
        ctx.moveTo(pos, thickness);
        ctx.lineTo(pos, thickness - len);
      } else {
        ctx.moveTo(thickness, pos);
        ctx.lineTo(thickness - len, pos);
      }
      ctx.stroke();
      if (isMajor) {
        const label = String(Math.round(v));
        if (horizontal) {
          ctx.fillText(label, pos + 3, 2);
        } else {
          ctx.save();
          ctx.translate(2, pos - 3);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(label, 0, 0);
          ctx.restore();
        }
      }
    }
  }, [zoom, panX, panY, stageW, stageH, horizontal]);

  return (
    <div className={`${styles.ruler} ${horizontal ? styles.h : styles.v}`}>
      <canvas ref={ref} />
    </div>
  );
}
