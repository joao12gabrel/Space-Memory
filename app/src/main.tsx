import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary'; // error-boundary-v145
import './index.css';
import { applyA11yPrefs, loadA11yPrefs } from './services/settingsUxV442'; // v442 acessibilidade guardada

applyA11yPrefs(loadA11yPrefs());

createRoot(document.getElementById('root')!).render(<ErrorBoundary label="A app"><App /></ErrorBoundary>);

// v110: atualizar service worker sem apagar dados/chaves do telemóvel.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || sessionStorage.getItem('sm-sw-reloaded')) return;
    reloading = true; sessionStorage.setItem('sm-sw-reloaded', '1'); window.location.reload(); // v263 sai da cache antiga uma vez
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => reg.update())
    .catch(() => undefined);
}
