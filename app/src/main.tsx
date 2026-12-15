import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary'; // error-boundary-v145
import './index.css';

createRoot(document.getElementById('root')!).render(<ErrorBoundary label="A app"><App /></ErrorBoundary>);

// v110: atualizar service worker sem apagar dados/chaves do telemóvel.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js?v=109', { updateViaCache: 'none' })
    .then((reg) => reg.update())
    .catch(() => undefined);
}
