import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './styles.css';
import App from './App';
import { getState, useUi } from './store';
(window as unknown as { __app: unknown }).__app = { getState };

function Boot() {
  const ui = useUi();
  useEffect(() => {
    const r = document.documentElement; const p = ui.prefs;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { r.dataset.theme = p.theme === 'system' ? (mq.matches ? 'dark' : 'light') : p.theme; };
    apply(); mq.addEventListener('change', apply);
    r.dataset.fs = p.font; r.dataset.contrast = String(p.contrast); r.dataset.motion = p.motion ? 'reduce' : 'full'; r.lang = p.lang;
    return () => mq.removeEventListener('change', apply);
  }, [ui.prefs]);
  return <App />;
}
createRoot(document.getElementById('root')!).render(<StrictMode><HashRouter><Boot /></HashRouter></StrictMode>);
