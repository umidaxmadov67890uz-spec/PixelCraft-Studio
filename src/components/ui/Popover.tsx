import { useLayoutEffect, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import styles from './ui.module.css';

export type Placement = 'right-start' | 'left-start' | 'bottom-start' | 'bottom-end' | 'top-start';

interface Props {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  placement?: Placement;
  offset?: number;
  className?: string;
  children: ReactNode;
}

const MARGIN = 8;

export function Popover({ open, onClose, anchorRef, placement = 'bottom-start', offset = 8, className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const place = () => {
      const a = anchorRef.current?.getBoundingClientRect();
      const el = ref.current;
      if (!a || !el) return;
      // offsetWidth/Height ignore the enter animation's scale transform.
      const p = { width: el.offsetWidth, height: el.offsetHeight };
      let top = 0;
      let left = 0;
      switch (placement) {
        case 'right-start':
          top = a.top;
          left = a.right + offset;
          break;
        case 'left-start':
          top = a.top;
          left = a.left - p.width - offset;
          break;
        case 'bottom-end':
          top = a.bottom + offset;
          left = a.right - p.width;
          break;
        case 'top-start':
          top = a.top - p.height - offset;
          left = a.left;
          break;
        default:
          top = a.bottom + offset;
          left = a.left;
      }
      // keep inside the viewport
      if (left + p.width > window.innerWidth - MARGIN) left = window.innerWidth - MARGIN - p.width;
      if (left < MARGIN) left = MARGIN;
      if (top + p.height > window.innerHeight - MARGIN) top = window.innerHeight - MARGIN - p.height;
      if (top < MARGIN) top = MARGIN;
      setPos((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }));
    };
    place();
    window.addEventListener('resize', place);
    const ro = new ResizeObserver(place);
    if (ref.current) ro.observe(ref.current);
    return () => {
      window.removeEventListener('resize', place);
      ro.disconnect();
    };
  }, [open, placement, offset, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || anchorRef.current?.contains(t)) return;
      closeRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open, anchorRef]);

  if (!open) return null;
  return createPortal(
    <div
      ref={ref}
      className={`${styles.popover} ${className ?? ''}`}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, visibility: pos ? 'visible' : 'hidden' }}
    >
      {children}
    </div>,
    document.body,
  );
}
