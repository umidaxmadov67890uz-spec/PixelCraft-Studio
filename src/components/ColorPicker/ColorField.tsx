import { useRef, useState } from 'react';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { parseColor, rgbToHex } from '../../utils/color';
import { BottomSheet } from '../BottomSheet/BottomSheet';
import { Popover } from '../ui/Popover';
import { ColorPicker } from './ColorPicker';
import styles from './ColorField.module.css';

interface Props {
  label: string;
  value: string;
  onChange: (c: string) => void;
  allowTransparent?: boolean;
}

function describe(value: string): string {
  const c = parseColor(value);
  if (!c || c.a === 0) return 'None';
  const hex = rgbToHex(c);
  return c.a < 1 ? `${hex} · ${Math.round(c.a * 100)}%` : hex;
}

/** Label + swatch that opens an individual Custom Color Picker. */
export function ColorField({ label, value, onChange, allowTransparent = true }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const mobile = useIsMobile();

  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <button
        ref={ref}
        type="button"
        className={`${styles.field} ${open ? styles.open : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${describe(value)}`}
      >
        <span className={`${styles.swatch} checker`}>
          <i style={{ background: value }} />
        </span>
        <span className={styles.hex}>{describe(value)}</span>
      </button>
      {mobile ? (
        <BottomSheet open={open} onClose={() => setOpen(false)} title={label} maxHeight="86dvh">
          <div className={styles.sheetBody}>
            <ColorPicker value={value} onChange={onChange} allowTransparent={allowTransparent} />
          </div>
        </BottomSheet>
      ) : (
        <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="left-start" offset={12}>
          <ColorPicker value={value} onChange={onChange} allowTransparent={allowTransparent} />
        </Popover>
      )}
    </div>
  );
}
