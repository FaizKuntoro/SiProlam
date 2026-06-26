// This file suppresses the benign "ResizeObserver loop" error that frequently appears in Chrome
// when using certain layout features or libraries (like Chart.js or React Tables).
// This error is harmless in production but triggers the Create React App error overlay in development.

if (typeof window !== 'undefined') {
  // 1. Patch ResizeObserver to debounce notifications
  // This actually prevents the loop error from happening by delaying the callback
  // to the next animation frame, breaking the synchronous layout loop.
  const OriginalResizeObserver = window.ResizeObserver;
  
  if (OriginalResizeObserver) {
    window.ResizeObserver = class extends OriginalResizeObserver {
      constructor(callback) {
        // Wrap the callback to run in the next animation frame
        super((entries, observer) => {
          window.requestAnimationFrame(() => {
            if (!Array.isArray(entries) || !entries.length) return;
            callback(entries, observer);
          });
        });
      }
    };
  }

  // 2. Aggressively suppress any remaining errors in the console
  const originalConsoleError = console.error;
  console.error = (...args) => {
    if (
      args.length > 0 &&
      typeof args[0] === 'string' &&
      (args[0].includes('ResizeObserver loop') || args[0].includes('ResizeObserver loop completed'))
    ) {
      return;
    }
    originalConsoleError.apply(console, args);
  };

  // 3. Stop the error from bubbling to the global window handler (and the CRA overlay)
  const stopResizeObserverError = (event) => {
    const msg = event.message || '';
    if (
      msg.includes('ResizeObserver loop completed with undelivered notifications') ||
      msg.includes('ResizeObserver loop limit exceeded')
    ) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  };

  window.addEventListener('error', stopResizeObserverError, { capture: true });
  
  // Also hook window.onerror for good measure (older style)
  const originalOnError = window.onerror;
  window.onerror = function(msg, url, lineNo, columnNo, error) {
    if (typeof msg === 'string' && (
        msg.includes('ResizeObserver loop') || 
        msg.includes('ResizeObserver loop completed')
    )) {
      return true; // Return true to prevent default handling
    }
    if (originalOnError) {
      return originalOnError(msg, url, lineNo, columnNo, error);
    }
    return false;
  };
}
