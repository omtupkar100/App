import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker so cached Zenium logo, icons, and offline banner load locally
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
