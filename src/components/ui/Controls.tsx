import type { ReactNode } from 'react';
import styles from './ui.module.css';

export interface SegOption<T extends string> {
  value: T;
  label?: ReactNode;
  title: string;
}

interface SegProps<T extends string> {
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
  disabled?: boolean;
  className?: string;
}

export function Segmented<T extends string>({ value, options, onChange, disabled, className }: SegProps<T>) {
  return (
    <div className={`${styles.seg} ${className ?? ''}`} role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          aria-label={o.title}
          aria-pressed={value === o.value}
          disabled={disabled}
          className={`${styles.segBtn} ${value === o.value ? styles.segOn : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label ?? o.title}
        </button>
      ))}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}

export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`${styles.switch} ${checked ? styles.switchOn : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.knob} />
    </button>
  );
}

export function Section({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={styles.section}>
      {title && (
        <header className={styles.sectionHead}>
          <h3>{title}</h3>
          {action}
        </header>
      )}
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      {children}
    </div>
  );
}
