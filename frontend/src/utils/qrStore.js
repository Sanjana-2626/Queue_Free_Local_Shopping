// The backend returns the QR image only when a reservation is created, so keep a copy in this browser.
const key = (code) => `qf_qr_${code}`;
export const saveQR = (code, dataUrl) => localStorage.setItem(key(code), dataUrl);
export const getQR = (code) => localStorage.getItem(key(code));
