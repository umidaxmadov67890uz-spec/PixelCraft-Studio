import type { CSSProperties } from 'react';
import { NumberInput } from './NumberInput';
import styles from './ui.module.css';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
  disabled?: boolean;
}

export function RangeField({ label, value, min, max, step = 1, onChange, suffix, disabled }: Props) {
  const fill = ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100;
  return (
    <div className={styles.rangeRow}>
      <div className={styles.rangeHead}>
        <span className={styles.fieldLabel}>{label}</span>
        <NumberInput
          className={styles.rangeNum}
          value={value}
          min={min}
          max={max}
          step={step}
          suffix={suffix}
          disabled={disabled}
          onChange={onChange}
          ariaLabel={label}
        />
      </div>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        disabled={disabled}
        aria-label={label}
        style={{ '--fill': `${fill}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
