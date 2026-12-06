import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { EyedropperProvider } from './lib/eyedropper';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <EyedropperProvider>
        <App />
      </EyedropperProvider>
    </ErrorBoundary>
  </StrictMode>,
);
