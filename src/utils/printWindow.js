/**
 * Safely opens a popup window and writes printable HTML content.
 * Alerts the user clearly if the browser blocks the popup.
 */
export function openPrintWindow(htmlContent, { features = '' } = {}) {
  const win = window.open('', '_blank', features);
  if (!win) {
    window.alert('Popup blocked by browser. Please allow popups for this site to view or print this document.');
    return null;
  }
  win.document.open();
  win.document.write(htmlContent);
  win.document.close();
  return win;
}
