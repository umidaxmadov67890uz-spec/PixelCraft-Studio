import {
  AlignHorizontalDistributeCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalDistributeCenter,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Group,
  Lock,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import { COLOR } from '../../constants/config';
import { engine } from '../../engine/CanvasEngine';
import { useEditorStore } from '../../store/editorStore';
import type { LineStyle, SelectionInfo } from '../../types';
import { ColorField } from '../ColorPicker/ColorField';
import { FontPicker, TextControls } from '../TextEditor/TextControls';
import { NumberInput } from '../ui/NumberInput';
import { RangeField } from '../ui/RangeField';
import { Field, Section, Segmented } from '../ui/Controls';
import { Tooltip } from '../Tooltip/Tooltip';
import styles from './PropertiesPanel.module.css';

const KIND_TITLE: Record<string, string> = {
  shape: 'Shape',
  text: 'Text',
  stroke: 'Drawing',
  line: 'Line',
  arrow: 'Arrow',
  image: 'Image',
  group: 'Group',
  multi: 'Multiple objects',
};

function IconAction({
  label,
  onClick,
  disabled,
  active,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip label={label} side="bottom">
      <button
        className={`icon-btn sm ${danger ? 'danger' : ''}`}
        onClick={onClick}
        disabled={disabled}
        data-active={active}
        aria-label={label}
      >
        {children}
      </button>
    </Tooltip>
  );
}

function ObjectActions({ sel }: { sel: SelectionInfo }) {
  return (
    <div className={styles.actions}>
      <IconAction label="Duplicate (Ctrl+D)" onClick={() => void engine.duplicate()}>
        <Copy size={16} />
      </IconAction>
      <IconAction label={sel.locked ? 'Unlock' : 'Lock'} onClick={() => engine.toggleLockSelected()} active={sel.locked}>
        {sel.locked ? <Lock size={16} /> : <Unlock size={16} />}
      </IconAction>
      <IconAction label="Group (Ctrl+G)" onClick={() => engine.group()} disabled={!sel.canGroup}>
        <Group size={16} />
      </IconAction>
      <IconAction label="Ungroup (Ctrl+Shift+G)" onClick={() => engine.ungroup()} disabled={!sel.canUngroup}>
        <Ungroup size={16} />
      </IconAction>
      <span className={styles.actionSep} />
      <IconAction label="Bring forward" onClick={() => engine.bringForward()}>
        <ArrowUp size={16} />
      </IconAction>
      <IconAction label="Send backward" onClick={() => engine.sendBackward()}>
        <ArrowDown size={16} />
      </IconAction>
      <IconAction label="Bring to front" onClick={() => engine.bringToFront()}>
        <ChevronsUp size={16} />
      </IconAction>
      <IconAction label="Send to back" onClick={() => engine.sendToBack()}>
        <ChevronsDown size={16} />
      </IconAction>
      <span className={styles.actionSep} />
      <IconAction label="Delete (Del)" onClick={() => engine.deleteSelected()} danger>
        <Trash2 size={16} />
      </IconAction>
    </div>
  );
}

function AlignSection({ sel }: { sel: SelectionInfo }) {
  return (
    <Section title={sel.count > 1 ? 'Align to selection' : 'Align to canvas'}>
      <div className={styles.alignGrid}>
        <IconAction label="Align left" onClick={() => engine.align('left')}>
          <AlignHorizontalJustifyStart size={16} />
        </IconAction>
        <IconAction label="Align center" onClick={() => engine.align('center')}>
          <AlignHorizontalJustifyCenter size={16} />
        </IconAction>
        <IconAction label="Align right" onClick={() => engine.align('right')}>
          <AlignHorizontalJustifyEnd size={16} />
        </IconAction>
        <IconAction label="Align top" onClick={() => engine.align('top')}>
          <AlignVerticalJustifyStart size={16} />
        </IconAction>
        <IconAction label="Align middle" onClick={() => engine.align('middle')}>
          <AlignVerticalJustifyCenter size={16} />
        </IconAction>
        <IconAction label="Align bottom" onClick={() => engine.align('bottom')}>
          <AlignVerticalJustifyEnd size={16} />
        </IconAction>
        <span className={styles.actionSep} />
        <IconAction label="Distribute horizontally (3+ objects)" onClick={() => engine.distribute('horizontal')} disabled={sel.count < 3}>
          <AlignHorizontalDistributeCenter size={16} />
        </IconAction>
        <IconAction label="Distribute vertically (3+ objects)" onClick={() => engine.distribute('vertical')} disabled={sel.count < 3}>
          <AlignVerticalDistributeCenter size={16} />
        </IconAction>
      </div>
    </Section>
  );
}

function TransformSection({ sel }: { sel: SelectionInfo }) {
  const multi = sel.kind === 'multi';
  const isText = sel.kind === 'text';
  return (
    <Section title="Position & size">
      <div className={styles.grid2}>
        <NumberInput label="X" value={sel.x} onChange={(x) => engine.applyTransform({ x })} />
        <NumberInput label="Y" value={sel.y} onChange={(y) => engine.applyTransform({ y })} />
        <NumberInput label="W" value={sel.width} min={1} disabled={multi} onChange={(width) => engine.applyTransform({ width })} />
        <NumberInput label="H" value={sel.height} min={1} disabled={multi || isText} onChange={(height) => engine.applyTransform({ height })} />
        <NumberInput label="∠" suffix="°" value={sel.angle} disabled={multi} onChange={(angle) => engine.applyTransform({ angle })} />
        {sel.hasCornerRadius && (
          <NumberInput label="R" value={sel.rx} min={0} max={1000} onChange={(rx) => engine.applyStyle({ rx })} ariaLabel="Corner radius" />
        )}
      </div>
    </Section>
  );
}

function AppearanceSection({ sel }: { sel: SelectionInfo }) {
  const isText = sel.kind === 'text';
  return (
    <Section title="Appearance">
      {sel.hasFill && (
        <ColorField label={isText ? 'Text color' : 'Fill'} value={sel.fill} onChange={(fill) => engine.applyStyle({ fill })} />
      )}
      {sel.hasStroke && (
        <>
          <ColorField label={isText ? 'Outline color' : 'Stroke'} value={sel.stroke} onChange={(stroke) => engine.applyStyle({ stroke })} />
          <RangeField
            label={isText ? 'Outline width' : 'Stroke width'}
            value={sel.strokeWidth}
            min={0}
            max={isText ? 40 : 100}
            suffix="px"
            onChange={(strokeWidth) => engine.applyStyle({ strokeWidth })}
          />
          {!isText && (
            <Field label="Line style">
              <Segmented<LineStyle>
                value={sel.lineStyle}
                onChange={(lineStyle) => engine.applyStyle({ lineStyle })}
                options={[
                  { value: 'solid', title: 'Solid', label: 'Solid' },
                  { value: 'dashed', title: 'Dashed', label: 'Dashed' },
                  { value: 'dotted', title: 'Dotted', label: 'Dotted' },
                ]}
              />
            </Field>
          )}
        </>
      )}
      <RangeField label="Opacity" value={sel.opacity} min={0} max={100} suffix="%" onChange={(opacity) => engine.applyStyle({ opacity })} />
    </Section>
  );
}

function SelectionProps({ sel }: { sel: SelectionInfo }) {
  return (
    <>
      <div className={styles.head}>
        <div>
          <h2>{sel.name}</h2>
          <span>{KIND_TITLE[sel.kind]}</span>
        </div>
        {sel.locked && <Lock size={15} className={styles.lockBadge} aria-label="Locked" />}
      </div>
      <div className={styles.actionsWrap}>
        <ObjectActions sel={sel} />
      </div>
      <AlignSection sel={sel} />
      <TransformSection sel={sel} />
      <AppearanceSection sel={sel} />
      {sel.text && (
        <Section title="Text">
          <TextControls text={sel.text} onChange={(p) => engine.applyStyle(p)} />
        </Section>
      )}
    </>
  );
}

function BrushSection() {
  const brush = useEditorStore((s) => s.brush);
  const setBrush = useEditorStore((s) => s.setBrush);
  return (
    <>
      <div className={styles.head}>
        <div>
          <h2>Brush</h2>
          <span>Draw freely on the canvas</span>
        </div>
      </div>
      <Section title="Brush">
        <ColorField label="Color" value={brush.color} allowTransparent={false} onChange={(color) => setBrush({ color })} />
        <RangeField label="Size" value={brush.size} min={1} max={100} suffix="px" onChange={(size) => setBrush({ size })} />
        <RangeField label="Opacity" value={brush.opacity} min={0} max={100} suffix="%" onChange={(opacity) => setBrush({ opacity })} />
        <Field label="Brush type">
          <Segmented
            value={brush.type}
            onChange={(type) => setBrush({ type })}
            options={[
              { value: 'round', title: 'Round', label: 'Round' },
              { value: 'square', title: 'Square', label: 'Square' },
            ]}
          />
        </Field>
        <div className={`${styles.brushPreview} checker`}>
          <span
            style={{
              width: Math.min(brush.size, 64),
              height: Math.min(brush.size, 64),
              background: brush.color,
              opacity: brush.opacity / 100,
              borderRadius: brush.type === 'round' ? '50%' : 2,
            }}
          />
        </div>
      </Section>
    </>
  );
}

function EraserSection() {
  const size = useEditorStore((s) => s.eraserSize);
  const setSize = useEditorStore((s) => s.setEraserSize);
  return (
    <>
      <div className={styles.head}>
        <div>
          <h2>Eraser</h2>
          <span>Erases freehand drawings only</span>
        </div>
      </div>
      <Section title="Eraser">
        <RangeField label="Size" value={size} min={1} max={100} suffix="px" onChange={setSize} />
        <p className={styles.hint}>Shapes, text and images are never erased. Select them and press Delete to remove them.</p>
      </Section>
    </>
  );
}

function TextDefaultsSection() {
  const t = useEditorStore((s) => s.defaults.text);
  const setText = useEditorStore((s) => s.setTextDefaults);
  return (
    <>
      <div className={styles.head}>
        <div>
          <h2>Text</h2>
          <span>Click on the canvas to add text</span>
        </div>
      </div>
      <Section title="New text style">
        <Field label="Font">
          <FontPicker value={t.fontFamily} onChange={(fontFamily) => setText({ fontFamily })} />
        </Field>
        <NumberInput label="Size" suffix="px" value={t.fontSize} min={1} max={800} onChange={(fontSize) => setText({ fontSize })} />
        <ColorField label="Color" value={t.fill} allowTransparent={false} onChange={(fill) => setText({ fill })} />
      </Section>
    </>
  );
}

function CanvasSection() {
  const w = useEditorStore((s) => s.canvasWidth);
  const h = useEditorStore((s) => s.canvasHeight);
  const bg = useEditorStore((s) => s.canvasBg);
  const defaults = useEditorStore((s) => s.defaults);
  const setDefaults = useEditorStore((s) => s.setDefaults);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showRulers = useEditorStore((s) => s.showRulers);
  const setShowGrid = useEditorStore((s) => s.setShowGrid);
  const setShowRulers = useEditorStore((s) => s.setShowRulers);
  const openModal = useEditorStore((s) => s.openModal);

  return (
    <>
      <div className={styles.head}>
        <div>
          <h2>Canvas</h2>
          <span>
            {w} × {h} px
          </span>
        </div>
      </div>
      <Section title="Canvas">
        <div className={styles.grid2}>
          <NumberInput label="W" suffix="px" value={w} min={16} max={8000} onChange={(v) => engine.setCanvasSize(v, h)} />
          <NumberInput label="H" suffix="px" value={h} min={16} max={8000} onChange={(v) => engine.setCanvasSize(w, v)} />
        </div>
        <ColorField label="Background" value={bg} allowTransparent={false} onChange={(c) => engine.setBackground(c)} />
        <div className={styles.grid2}>
          <button className={`btn ${showGrid ? styles.btnOn : ''}`} onClick={() => setShowGrid(!showGrid)}>
            Grid
          </button>
          <button className={`btn ${showRulers ? styles.btnOn : ''}`} onClick={() => setShowRulers(!showRulers)}>
            Rulers
          </button>
        </div>
        <button className="btn block" onClick={() => openModal('canvasSize')}>
          Canvas size presets…
        </button>
      </Section>
      <Section title="New shape style">
        <ColorField label="Fill" value={defaults.fill} onChange={(fill) => setDefaults({ fill })} />
        <ColorField label="Stroke" value={defaults.stroke} onChange={(stroke) => setDefaults({ stroke })} />
        <RangeField
          label="Stroke width"
          value={defaults.strokeWidth}
          min={0}
          max={40}
          suffix="px"
          onChange={(strokeWidth) => setDefaults({ strokeWidth })}
        />
        <button
          className="btn block"
          onClick={() =>
            setDefaults({ fill: COLOR.objectFill, stroke: COLOR.objectStroke, strokeWidth: 2 })
          }
        >
          Reset to defaults
        </button>
      </Section>
      <AlignTextHint />
    </>
  );
}

function AlignTextHint() {
  return (
    <p className={styles.hint} style={{ padding: '0 16px 16px' }}>
      Select an object to edit its properties. Hold Shift to select several.
    </p>
  );
}

/** Properties Inspector body — adapts to the active tool and the current selection. */
export function PropertiesPanel() {
  const tool = useEditorStore((s) => s.tool);
  const sel = useEditorStore((s) => s.selection);

  if (tool === 'draw') return <BrushSection />;
  if (tool === 'eraser') return <EraserSection />;
  if (sel) return <SelectionProps sel={sel} />;
  if (tool === 'text') return <TextDefaultsSection />;
  return <CanvasSection />;
}
