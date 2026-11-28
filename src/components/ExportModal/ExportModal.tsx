import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import type { ExportFormat } from '../../types';
import { ColorField } from '../ColorPicker/ColorField';
import { Modal } from '../ui/Modal';
import { RangeField } from '../ui/RangeField';
import { Field, Segmented, Switch } from '../ui/Controls';
import styles from './ExportModal.module.css';

export function ExportModal({ onClose }: { onClose: () => void }) {
  const projectName = useEditorStore((s) => s.projectName);
  const cw = useEditorStore((s) => s.canvasWidth);
  const ch = useEditorStore((s) => s.canvasHeight);
  const canvasBg = useEditorStore((s) => s.canvasBg);
  const showToast = useEditorStore((s) => s.showToast);

  const [format, setFormat] = useState<ExportFormat>('png');
  const [name, setName] = useState(projectName);
  const [scale, setScale] = useState(1);
  const [quality, setQuality] = useState(92);
  const [transparent, setTransparent] = useState(false);
  const [jpgBg, setJpgBg] = useState('#FFFFFF');
  const [busy, setBusy] = useState(false);

  const preview = useMemo(() => engine.previewDataURL(560), []);

  const isJpg = format === 'jpg';
  const isSvg = format === 'svg';
  const bg = isJpg ? jpgBg : transparent ? null : canvasBg;
  const outW = isSvg ? cw : Math.round(cw * scale);
  const outH = isSvg ? ch : Math.round(ch * scale);

  const doExport = async () => {
    setBusy(true);
    try {
      await engine.exportProject({
        format,
        name,
        scale,
        quality: quality / 100,
        transparent: !isJpg && transparent,
        background: isJpg ? jpgBg : canvasBg,
      });
      showToast(`Exported ${format.toUpperCase()}`, 'success');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Export"
      onClose={onClose}
      width={520}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={doExport} disabled={busy}>
            <Download size={16} /> {busy ? 'Exporting…' : `Export ${format.toUpperCase()}`}
          </button>
        </>
      }
    >
      <div className={styles.layout}>
        <div className={`${styles.preview} ${bg ? '' : 'checker'}`} style={bg ? { background: bg } : undefined}>
          {preview && <img src={preview} alt="Export preview" draggable={false} />}
          <span className={styles.dim}>
            {outW} × {outH} px
          </span>
        </div>

        <div className={styles.form}>
          <Field label="Format">
            <Segmented<ExportFormat>
              value={format}
              onChange={setFormat}
              options={[
                { value: 'png', title: 'PNG', label: 'PNG' },
                { value: 'jpg', title: 'JPG', label: 'JPG' },
                { value: 'svg', title: 'SVG', label: 'SVG' },
              ]}
            />
          </Field>

          <Field label="File name">
            <div className={styles.name}>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label="File name"
              />
              <span>.{format}</span>
            </div>
          </Field>

          {!isSvg && (
            <Field label="Resolution">
              <Segmented<string>
                value={String(scale)}
                onChange={(v) => setScale(Number(v))}
                options={[
                  { value: '1', title: '1× (original)', label: '1×' },
                  { value: '2', title: '2×', label: '2×' },
                  { value: '3', title: '3×', label: '3×' },
                ]}
              />
            </Field>
          )}

          {isJpg && (
            <>
              <RangeField label="Quality" value={quality} min={10} max={100} suffix="%" onChange={setQuality} />
              <ColorField label="Background" value={jpgBg} allowTransparent={false} onChange={setJpgBg} />
            </>
          )}

          {!isJpg && (
            <label className={styles.switchRow}>
              <span>
                Transparent background
                <small>{format.toUpperCase()} keeps the empty canvas see-through</small>
              </span>
              <Switch checked={transparent} onChange={setTransparent} label="Transparent background" />
            </label>
          )}
        </div>
      </div>
    </Modal>
  );
}
