import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { Check, Copy } from 'lucide-react';
import { PALETTE } from '../../constants/config';
import { useEditorStore } from '../../store/editorStore';
import {
  colorsEqual,
  formatColor,
  hslToRgb,
  hsvToRgb,
  parseColor,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  type HSVA,
} from '../../utils/color';
import { copyText } from '../../utils/file';
import { clamp } from '../../utils/helpers';
import { NumberInput } from '../ui/NumberInput';
import { Segmented } from '../ui/Controls';
import styles from './ColorPicker.module.css';

interface Props {
  value: string;
  onChange: (color: string) => void;
  allowTransparent?: boolean;
}

const toHsva = (c: string): HSVA => {
  const rgba = parseColor(c) ?? { r: 0, g: 0, b: 0, a: 1 };
  return rgbToHsv(rgba);
};

/** Pointer-drag helper for 1D / 2D slider surfaces. */
function useDrag(onMove: (x: number, y: number) => void) {
  const cb = useRef(onMove);
  cb.current = onMove;
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      cb.current(clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1));
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    move(e.nativeEvent);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  return { onPointerDown };
}

export function ColorPicker({ value, onChange, allowTransparent = true }: Props) {
  const recent = useEditorStore((s) => s.recentColors);
  const addRecent = useEditorStore((s) => s.addRecentColor);
  const showToast = useEditorStore((s) => s.showToast);

  const [hsva, setHsva] = useState<HSVA>(() => toHsva(value));
  const [mode, setMode] = useState<'hex' | 'rgb' | 'hsl'>('hex');
  const [copied, setCopied] = useState(false);
  const last = useRef(value);
  const changed = useRef(false);

  // Follow external changes (e.g. selection switched) without losing the hue of greys.
  useEffect(() => {
    if (colorsEqual(value, last.current)) return;
    last.current = value;
    const n = toHsva(value);
    setHsva((prev) => ({ ...n, h: n.s === 0 || n.v === 0 ? prev.h : n.h }));
  }, [value]);

  useEffect(
    () => () => {
      if (changed.current) addRecent(last.current);
    },
    [addRecent],
  );

  const emit = (next: HSVA) => {
    setHsva(next);
    const out = formatColor(hsvToRgb(next));
    last.current = out;
    changed.current = true;
    onChange(out);
  };

  const rgb = hsvToRgb(hsva);
  const hsl = rgbToHsl(rgb);
  const hex = rgbToHex(rgb);
  const hueColor = rgbToHex(hsvToRgb({ h: hsva.h, s: 1, v: 1, a: 1 }));

  const sv = useDrag((x, y) => emit({ ...hsva, s: x, v: 1 - y }));
  const hue = useDrag((x) => emit({ ...hsva, h: x * 360 }));
  const alpha = useDrag((x) => emit({ ...hsva, a: Math.round(x * 100) / 100 }));

  // HEX input (local text so partial typing is allowed)
  const [hexText, setHexText] = useState(hex);
  const [hexFocus, setHexFocus] = useState(false);
  const [hexBad, setHexBad] = useState(false);
  useEffect(() => {
    if (!hexFocus) {
      setHexText(hex);
      setHexBad(false);
    }
  }, [hex, hexFocus]);

  const setFromRgba = (r: number, g: number, b: number, keepHue = hsva.h) => {
    const n = rgbToHsv({ r, g, b, a: hsva.a });
    emit({ ...n, h: n.s === 0 ? keepHue : n.h });
  };

  const pickSwatch = (c: string) => {
    const n = toHsva(c);
    emit({ ...n, h: n.s === 0 ? hsva.h : n.h, a: parseColor(c)?.a ?? 1 });
  };

  const doCopy = async () => {
    const text = hsva.a < 1 ? formatColor(rgb) : hex;
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
      showToast(`Copied ${text}`, 'success');
    }
  };

  const isTransparentNow = hsva.a === 0;

  return (
    <div className={styles.picker}>
      <div
        className={styles.sv}
        style={{ '--hue': hueColor } as CSSProperties}
        {...sv}
        role="slider"
        aria-label="Saturation and brightness"
        aria-valuetext={`Saturation ${Math.round(hsva.s * 100)}%, brightness ${Math.round(hsva.v * 100)}%`}
      >
        <span className={styles.svThumb} style={{ left: `${hsva.s * 100}%`, top: `${(1 - hsva.v) * 100}%`, background: hex }} />
      </div>

      <div className={styles.sliders}>
        <div className={styles.previewWrap}>
          <div className={`${styles.preview} checker`}>
            <span style={{ background: formatColor(rgb) === 'transparent' ? 'transparent' : formatColor(rgb) }} />
          </div>
        </div>
        <div className={styles.sliderCol}>
          <div className={`${styles.track} ${styles.hueTrack}`} {...hue} role="slider" aria-label="Hue" aria-valuenow={Math.round(hsva.h)}>
            <span className={styles.thumb} style={{ left: `${(hsva.h / 360) * 100}%`, background: hueColor }} />
          </div>
          <div className={`${styles.track} checker`} {...alpha} role="slider" aria-label="Opacity" aria-valuenow={Math.round(hsva.a * 100)}>
            <div className={styles.alphaFill} style={{ background: `linear-gradient(to right, transparent, ${hex})` }} />
            <span className={styles.thumb} style={{ left: `${hsva.a * 100}%` }} />
          </div>
        </div>
      </div>

      <div className={styles.inputs}>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'hex', title: 'HEX', label: 'HEX' },
            { value: 'rgb', title: 'RGB', label: 'RGB' },
            { value: 'hsl', title: 'HSL', label: 'HSL' },
          ]}
        />
        <div className={styles.inputRow}>
          {mode === 'hex' && (
            <input
              className={`input mono ${hexBad ? styles.bad : ''}`}
              value={hexText}
              spellCheck={false}
              maxLength={9}
              aria-label="HEX color"
              onFocus={(e) => {
                setHexFocus(true);
                e.target.select();
              }}
              onBlur={() => setHexFocus(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                e.stopPropagation();
              }}
              onChange={(e) => {
                const t = e.target.value;
                setHexText(t);
                const clean = t.startsWith('#') ? t : `#${t}`;
                const c = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(clean) ? parseColor(clean) : null;
                setHexBad(!c);
                if (c) {
                  const n = rgbToHsv(c);
                  emit({ ...n, h: n.s === 0 ? hsva.h : n.h, a: clean.length === 9 ? c.a : hsva.a });
                }
              }}
            />
          )}
          {mode === 'rgb' && (
            <>
              <NumberInput label="R" value={rgb.r} min={0} max={255} onChange={(v) => setFromRgba(Math.round(v), rgb.g, rgb.b)} />
              <NumberInput label="G" value={rgb.g} min={0} max={255} onChange={(v) => setFromRgba(rgb.r, Math.round(v), rgb.b)} />
              <NumberInput label="B" value={rgb.b} min={0} max={255} onChange={(v) => setFromRgba(rgb.r, rgb.g, Math.round(v))} />
            </>
          )}
          {mode === 'hsl' && (
            <>
              <NumberInput
                label="H"
                value={Math.round(hsl.h)}
                min={0}
                max={360}
                onChange={(v) => {
                  const c = hslToRgb({ ...hsl, h: v });
                  setFromRgba(c.r, c.g, c.b, v);
                }}
              />
              <NumberInput
                label="S"
                value={Math.round(hsl.s * 100)}
                min={0}
                max={100}
                onChange={(v) => {
                  const c = hslToRgb({ ...hsl, s: v / 100 });
                  setFromRgba(c.r, c.g, c.b, hsl.h);
                }}
              />
              <NumberInput
                label="L"
                value={Math.round(hsl.l * 100)}
                min={0}
                max={100}
                onChange={(v) => {
                  const c = hslToRgb({ ...hsl, l: v / 100 });
                  setFromRgba(c.r, c.g, c.b, hsl.h);
                }}
              />
            </>
          )}
          <NumberInput
            className={styles.alphaNum}
            label="A"
            suffix="%"
            value={Math.round(hsva.a * 100)}
            min={0}
            max={100}
            onChange={(v) => emit({ ...hsva, a: Math.round(v) / 100 })}
          />
          <button className="icon-btn sm" onClick={doCopy} title="Copy color" aria-label="Copy color">
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
      </div>

      <div className={styles.group}>
        <span className={styles.groupLabel}>Presets</span>
        <div className={styles.swatches}>
          {allowTransparent && (
            <button
              className={`${styles.swatch} checker ${isTransparentNow ? styles.sel : ''}`}
              title="Transparent"
              aria-label="Transparent"
              onClick={() => emit({ ...hsva, a: 0 })}
            >
              <span className={styles.none} />
            </button>
          )}
          {PALETTE.map((c) => (
            <button
              key={c}
              className={`${styles.swatch} ${!isTransparentNow && colorsEqual(hex, c) && hsva.a === 1 ? styles.sel : ''}`}
              style={{ background: c }}
              title={c}
              aria-label={c}
              onClick={() => pickSwatch(c)}
            />
          ))}
        </div>
      </div>

      {recent.length > 0 && (
        <div className={styles.group}>
          <span className={styles.groupLabel}>Recent</span>
          <div className={styles.swatches}>
            {recent.map((c) => (
              <button
                key={c}
                className={`${styles.swatch} checker`}
                title={c}
                aria-label={`Recent color ${c}`}
                onClick={() => pickSwatch(c)}
              >
                <span className={styles.fill} style={{ background: c }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
