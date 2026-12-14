import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// v110: atualizar service worker sem apagar dados/chaves do telemóvel.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js?v=109', { updateViaCache: 'none' })
    .then((reg) => reg.update())
    .catch(() => undefined);
}
