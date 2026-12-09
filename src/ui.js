// 작은 화면 도우미 — 알림(toast), 결과 창(modal), 아이콘
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer = 0;
export function toast(message, kind = '') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 3200);
}

const modalRoot = () => document.getElementById('modal-root');

export function openModal(html, { onClose = null, closable = true } = {}) {
  const root = modalRoot();
  if (!root) return () => {};
  root.hidden = false;
  root.innerHTML = `<div class="modal-back" data-close="1"></div><div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  document.body.classList.add('modal-open');
  const close = () => {
    root.hidden = true;
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (onClose) onClose();
  };
  root.querySelector('[data-close]')?.addEventListener('click', () => { if (closable) close(); });
  root.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', close));
  document.addEventListener('keydown', function onKey(e) {
    if (e.key === 'Escape' && closable) { document.removeEventListener('keydown', onKey); close(); }
  });
  return close;
}

export function closeModal() {
  const root = modalRoot();
  if (!root) return;
  root.hidden = true;
  root.innerHTML = '';
  document.body.classList.remove('modal-open');
}

const svg = (body, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${body}</svg>`;

export const ICON = {
  keyboard: (s) => svg('<rect x="2" y="5" width="20" height="14"/><path d="M5 9h1M8 9h1M11 9h1M14 9h1M17 9h1M5 12h1M8 12h1M11 12h1M14 12h1M17 12h1M7 16h10"/>', s),
  word: (s) => svg('<path d="M4 6h16M4 12h10M4 18h7"/><path d="M17 13l3 3-3 3"/>', s),
  quote: (s) => svg('<path d="M4 6h6v6H4zM4 12c0 3-1 4-3 5M14 6h6v6h-6zM14 12c0 3-1 4-3 5"/>', s),
  book: (s) => svg('<path d="M4 4h7v16H4zM13 4h7v16h-7z"/><path d="M7 8h2M16 8h2"/>', s),
  chart: (s) => svg('<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V7M16 16v-8M20 16v-3"/>', s),
  trophy: (s) => svg('<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M10 18h4M9 21h6"/>', s),
  spark: (s) => svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>', s),
  clock: (s) => svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', s),
  target: (s) => svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', s),
  check: (s) => svg('<path d="M4 12l5 5L20 6"/>', s),
  reload: (s) => svg('<path d="M20 11a8 8 0 1 0-2 6"/><path d="M20 5v6h-6"/>', s),
  next: (s) => svg('<path d="M5 12h13M13 6l6 6-6 6"/>', s),
  hand: (s) => svg('<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-3a1.5 1.5 0 0 1 3 0"/>', s),
  user: (s) => svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', s),
  medal: (s) => svg('<circle cx="12" cy="14" r="6"/><path d="M9 8L6 3h12l-3 5M12 11l1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 13.3l2-.3z"/>', s),
  fire: (s) => svg('<path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 2 1.5 2 2 1 .5-1 1-3 1-6z"/>', s),
  login: (s) => svg('<path d="M10 4H4v16h6M15 8l4 4-4 4M9 12h10"/>', s),
  close: (s) => svg('<path d="M6 6l12 12M18 6L6 18"/>', s),
};
