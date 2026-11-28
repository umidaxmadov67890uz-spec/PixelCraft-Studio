import { useRef, useState } from 'react';
import { Bold, Check, ChevronDown, Italic, Underline, AlignCenter, AlignLeft, AlignRight } from 'lucide-react';
import { FONTS, fontStack } from '../../constants/fonts';
import { useIsMobile } from '../../hooks/useMediaQuery';
import type { StyleChange, TextInfo } from '../../types';
import { BottomSheet } from '../BottomSheet/BottomSheet';
import { NumberInput } from '../ui/NumberInput';
import { Popover } from '../ui/Popover';
import { RangeField } from '../ui/RangeField';
import { Field, Segmented } from '../ui/Controls';
import styles from './TextEditor.module.css';

function FontList({ value, onPick }: { value: string; onPick: (name: string) => void }) {
  return (
    <div className={styles.fontList} role="listbox" aria-label="Fonts">
      {FONTS.map((f) => (
        <button
          key={f.name}
          role="option"
          aria-selected={f.name === value}
          className={`${styles.fontItem} ${f.name === value ? styles.fontOn : ''}`}
          style={{ fontFamily: f.stack }}
          onClick={() => onPick(f.name)}
        >
          <span>{f.name}</span>
          {f.name === value && <Check size={15} />}
        </button>
      ))}
    </div>
  );
}

/** Font dropdown — each family name is rendered in its own typeface. */
export function FontPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const mobile = useIsMobile();
  const pick = (name: string) => {
    onChange(name);
    setOpen(false);
  };
  return (
    <>
      <button
        ref={ref}
        type="button"
        className={`${styles.fontBtn} ${open ? styles.fontBtnOpen : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Font family: ${value}`}
      >
        <span style={{ fontFamily: fontStack(value) }}>{value}</span>
        <ChevronDown size={15} />
      </button>
      {mobile ? (
        <BottomSheet open={open} onClose={() => setOpen(false)} title="Font" maxHeight="70dvh">
          <FontList value={value} onPick={pick} />
        </BottomSheet>
      ) : (
        <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="left-start" offset={12}>
          <FontList value={value} onPick={pick} />
        </Popover>
      )}
    </>
  );
}

interface Props {
  text: TextInfo;
  onChange: (patch: StyleChange) => void;
}

/** Text content + typography controls for the selected text object. */
export function TextControls({ text, onChange }: Props) {
  return (
    <>
      <Field label="Text">
        <textarea
          className={styles.textarea}
          value={text.content}
          rows={3}
          aria-label="Text content"
          onChange={(e) => onChange({ content: e.target.value })}
          onKeyDown={(e) => e.stopPropagation()}
        />
      </Field>

      <Field label="Font">
        <FontPicker value={text.fontFamily} onChange={(fontFamily) => onChange({ fontFamily })} />
      </Field>

      <div className={styles.row}>
        <NumberInput label="Size" suffix="px" value={text.fontSize} min={1} max={800} onChange={(fontSize) => onChange({ fontSize })} />
        <div className={styles.toggles}>
          <button
            className="icon-btn sm"
            data-active={text.bold}
            aria-pressed={text.bold}
            aria-label="Bold"
            title="Bold"
            onClick={() => onChange({ bold: !text.bold })}
          >
            <Bold size={16} />
          </button>
          <button
            className="icon-btn sm"
            data-active={text.italic}
            aria-pressed={text.italic}
            aria-label="Italic"
            title="Italic"
            onClick={() => onChange({ italic: !text.italic })}
          >
            <Italic size={16} />
          </button>
          <button
            className="icon-btn sm"
            data-active={text.underline}
            aria-pressed={text.underline}
            aria-label="Underline"
            title="Underline"
            onClick={() => onChange({ underline: !text.underline })}
          >
            <Underline size={16} />
          </button>
        </div>
      </div>

      <Field label="Alignment">
        <Segmented
          value={text.align}
          onChange={(align) => onChange({ align })}
          options={[
            { value: 'left', title: 'Align left', label: <AlignLeft size={16} /> },
            { value: 'center', title: 'Align center', label: <AlignCenter size={16} /> },
            { value: 'right', title: 'Align right', label: <AlignRight size={16} /> },
          ]}
        />
      </Field>

      <RangeField
        label="Letter spacing"
        value={text.charSpacing}
        min={-200}
        max={1000}
        step={10}
        onChange={(charSpacing) => onChange({ charSpacing })}
      />
    </>
  );
}
