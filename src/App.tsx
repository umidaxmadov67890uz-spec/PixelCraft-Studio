import { CanvasWorkspace } from './components/Canvas/CanvasWorkspace';
import { Header } from './components/Header/Header';
import { MobileLayout } from './components/Mobile/MobileLayout';
import { ModalHost } from './components/Settings/Modals';
import { Sidebar } from './components/Sidebar/Sidebar';
import { Toolbar } from './components/Toolbar/Toolbar';
import { Toast } from './components/ui/Toast';
import { useIsMobile } from './hooks/useMediaQuery';
import { useShortcuts } from './hooks/useShortcuts';
import styles from './App.module.css';

export default function App() {
  const mobile = useIsMobile();
  useShortcuts();

  return (
    <>
      {mobile ? (
        <MobileLayout />
      ) : (
        <div className={styles.app}>
          <Header />
          <div className={styles.body}>
            <Toolbar />
            <main className={styles.main}>
              <CanvasWorkspace />
            </main>
            <Sidebar />
          </div>
        </div>
      )}
      <ModalHost />
      <Toast />
    </>
  );
}
