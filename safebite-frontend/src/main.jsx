import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { clearSavedVerdicts } from './utils/device';
import { lang } from './utils/lang';
import ErrorBoundary from './ErrorBoundary';
import './index.css';

// 📱 FIX: Removed the 'touchmove' listener that was killing scroll on Android
// 📱 FIX: Removed 'onbeforeunload'

// 📱 Optional: Simple Pull-to-Refresh Logic (Safe to keep)
let startY = 0;
window.addEventListener('touchstart', e => {
    startY = e.touches[0].clientY;
}, { passive: true });

window.addEventListener('touchend', e => {
    const endY = e.changedTouches[0].clientY;
    // Only refresh if at top of page and pulled down significantly
    if (window.scrollY === 0 && endY - startY > 150) {
        if (navigator.vibrate) navigator.vibrate(20);
        window.location.reload();
    }
}, { passive: true });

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