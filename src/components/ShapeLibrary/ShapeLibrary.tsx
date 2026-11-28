import { SHAPES, SHAPE_CATEGORIES } from '../../constants/shapes';
import type { ShapeDef } from '../../types';
import styles from './ShapeLibrary.module.css';

export function ShapePreview({ def, size = 40 }: { def: ShapeDef; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-6 -6 112 112" aria-hidden="true">
      <path
        d={def.path}
        fill={def.outline ? 'none' : 'rgba(99, 102, 241, 0.18)'}
        stroke="#6366F1"
        strokeWidth={def.outline ? 2.4 : 1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface Props {
  onPick: (id: string) => void;
}

/** Categorised library of 40 shapes. Click a shape to add it to the canvas. */
export function ShapeLibrary({ onPick }: Props) {
  return (
    <div className={styles.library}>
      {SHAPE_CATEGORIES.map((cat) => (
        <section key={cat.id} className={styles.cat}>
          <h3>{cat.title}</h3>
          <div className={styles.grid}>
            {SHAPES.filter((s) => s.category === cat.id).map((s) => (
              <button key={s.id} className={styles.item} onClick={() => onPick(s.id)} title={s.name} aria-label={`Add ${s.name}`}>
                <ShapePreview def={s} />
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
