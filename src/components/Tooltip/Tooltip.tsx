import type { ReactNode } from 'react';
import styles from './Tooltip.module.css';

interface Props {
  label: string;
  shortcut?: string;
  side?: 'right' | 'bottom' | 'top' | 'left';
  children: ReactNode;
  className?: string;
}

export function Tooltip({ label, shortcut, side = 'bottom', children, className }: Props) {
  return (
    <span className={`${styles.wrap} ${className ?? ''}`}>
      {children}
      <span role="tooltip" className={`${styles.tip} ${styles[side]}`}>
        {label}
        {shortcut && <kbd className={styles.kbd}>{shortcut}</kbd>}
      </span>
    </span>
  );
}
