import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { EyedropperProvider } from './lib/eyedropper';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <EyedropperProvider>
      <App />
    </EyedropperProvider>
  </StrictMode>
);
