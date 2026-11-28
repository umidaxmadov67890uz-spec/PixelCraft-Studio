import { useEffect, useRef, useState } from 'react';
import { clamp } from '../../utils/helpers';
import styles from './ui.module.css';

interface Props {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  suffix?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

const fmt = (v: number) => (Number.isFinite(v) ? String(Math.round(v * 10) / 10) : '');

export function NumberInput({ value, onChange, min, max, step = 1, label, suffix, disabled, className, ariaLabel }: Props) {
  const [text, setText] = useState(fmt(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(fmt(value));
  }, [value]);

  const emit = (n: number) => onChange(clamp(n, min ?? -Infinity, max ?? Infinity));

  return (
    <label className={`${styles.num} ${disabled ? styles.numDisabled : ''} ${className ?? ''}`}>
      {label && <span className={styles.numLabel}>{label}</span>}
      <input
        className={styles.numInput}
        value={text}
        disabled={disabled}
        inputMode="decimal"
        aria-label={ariaLabel ?? label}
        onFocus={(e) => {
          focused.current = true;
          e.target.select();
        }}
        onBlur={() => {
          focused.current = false;
          setText(fmt(value));
        }}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseFloat(e.target.value);
          if (Number.isFinite(n)) emit(n);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const dir = e.key === 'ArrowUp' ? 1 : -1;
            const next = Math.round((value + dir * step * (e.shiftKey ? 10 : 1)) * 100) / 100;
            emit(next);
            setText(fmt(clamp(next, min ?? -Infinity, max ?? Infinity)));
          }
          e.stopPropagation();
        }}
      />
      {suffix && <span className={styles.numSuffix}>{suffix}</span>}
    </label>
  );
}
