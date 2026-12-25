import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { warmUp } from './lib/api';
import { registerServiceWorker } from './lib/pwa';

if (!location.pathname.startsWith('/admin')) warmUp();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerServiceWorker();
