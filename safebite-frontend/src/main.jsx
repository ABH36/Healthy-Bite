import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { clearSavedVerdicts } from './utils/device';
import { lang } from './utils/lang';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

// Older versions cached private profiles and verdicts here. Remove them from users' phones.
window.caches?.delete('safebite-api-cache').catch(() => {});

// Verdicts saved by older versions used other rules, or did not cover the family
if (localStorage.getItem('hb_rules_version') !== '3') {
    clearSavedVerdicts();
    localStorage.setItem('hb_rules_version', '3');
}

document.documentElement.lang = lang;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);
