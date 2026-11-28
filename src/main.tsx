import { createRoot } from 'react-dom/client';
import './styles/variables.css';
import './styles/global.css';
import App from './App';
import { engine } from './engine/CanvasEngine';
import { useEditorStore } from './store/editorStore';

// Dev-only handle used by the automated browser checks (.qa) and for debugging in the console.
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__pixelcraft = { engine, store: useEditorStore };
}

// Note: React.StrictMode is intentionally not used — the Fabric.js canvas is a
// long-lived imperative object and must be created exactly once per mount.
createRoot(document.getElementById('root')!).render(<App />);
