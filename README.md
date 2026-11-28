# PixelCraft Studio

Professional online drawing & design editor that runs entirely in the browser
(React 19 · TypeScript · Vite · Fabric.js 7 · Zustand · Lucide). No backend, no account.

## Run

```bash
npm install            # if devDependencies are skipped (NODE_ENV=production): npm install --include=dev
npm run dev            # http://localhost:5173
npm run build          # type-check + production build -> dist/
npm run preview        # serve the production build
```

## What it does

- **Free draw** (round / square brush, 1–100 px, opacity) and a **vector eraser** (1–100 px)
  that cuts freehand strokes into pieces. It never deletes shapes, text or images.
- **40 shapes** in 4 categories, **text** with 20 fonts (bold / italic / underline / outline / spacing),
  **line & arrow tools**, **image upload** (button, drag & drop, paste).
- Select, move, resize, rotate, multi-select (Shift), copy / paste / duplicate, delete, lock,
  group / ungroup, z-order, align & distribute, layers panel (hide, lock, delete, rename, drag to reorder).
- **Custom colour picker** (gradient area, hue, opacity, HEX / RGB / HSL, copy, recent, presets, transparent) —
  separate instances for fill, stroke, text, brush…
- Zoom 10–500 % (Ctrl + wheel, buttons, presets, fit), pan (Space + drag, Hand tool, wheel),
  grid, rulers, canvas size & background.
- **Undo / redo**, **autosave** (IndexedDB, localStorage fallback) — reload keeps your work.
- **Export** PNG / JPG / SVG with a preview, file name, 1–3× resolution, JPG quality + background,
  transparent PNG / SVG.
- **Separate mobile UI** (≤ 820 px): floating bottom toolbar, bottom sheets for shapes, properties,
  layers, colour picker; one-finger draw / drag, two-finger pinch-zoom & pan.

## Shortcuts

`V` select · `M` move · `B` brush · `E` eraser · `T` text · `U` shapes · `L` line · `A` arrow · `I` image · `H` hand ·
`Ctrl+Z / Ctrl+Shift+Z` undo / redo · `Ctrl+C / V / D` copy / paste / duplicate · `Delete` · `Ctrl+A` ·
`Ctrl+S` save · `Ctrl+G / Ctrl+Shift+G` group / ungroup · `+ / - / 0` zoom · `Space + drag` pan · arrows nudge.
Shortcuts are ignored while you type in an input or edit canvas text.

## Structure

```
src/
  components/   Header, Toolbar (left tools), Canvas, Sidebar (right panel), PropertiesPanel,
                LayersPanel, ColorPicker, ShapeLibrary, TextEditor, ExportModal, Settings,
                BottomSheet, Tooltip, Mobile, ui (shared primitives)
  engine/       CanvasEngine (Fabric wrapper: tools, history, persistence, export), eraser,
                StrokeBrush, shapeFactory, gestures (touch), objectMeta
  store/        Zustand store (UI + editor state)
  hooks/        useShortcuts, useMediaQuery
  constants/    design tokens, 40 shapes, 20 fonts, tools, shortcuts
  utils/        colour maths, geometry, file helpers, IndexedDB storage
  types/ styles/
```

## Notes

- Objects may be placed outside the artboard (like Figma); only the artboard area is exported.
- SVG export embeds a Google-Fonts `@import` for the Google fonts used; the other fonts need to be installed
  where the SVG is opened.
- In dev mode `window.__pixelcraft` exposes the engine and store for debugging.
