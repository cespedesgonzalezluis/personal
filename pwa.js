(() => {
  'use strict';
  const root = document.documentElement;
  const display = window.matchMedia('(display-mode: standalone)');
  const updateMode = () => root.classList.toggle('pf-standalone', display.matches || navigator.standalone === true);
  const updateNetwork = () => root.classList.toggle('pf-offline', !navigator.onLine);
  updateMode();
  updateNetwork();
  if (display.addEventListener) display.addEventListener('change', updateMode);
  else if (display.addListener) display.addListener(updateMode);
  window.addEventListener('online', updateNetwork);
  window.addEventListener('offline', updateNetwork);
  window.addEventListener('pageshow', () => { updateMode(); updateNetwork(); });
  // No forced reload: an update must never interrupt a financial edit.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
      .catch(error => console.warn('No se pudo activar el modo PWA:', error));
  }
})();
