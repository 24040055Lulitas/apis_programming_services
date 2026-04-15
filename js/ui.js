/* modules/ui.js — UI wiring, topbar, misc */
'use strict';

// ── Topbar API pips ──────────────────────────────────────
(function() {
  const pips = NX.$('#api-pips');
  if (!pips) return;
  const apis = [
    { n:'GEO',    c:'var(--c-cyan)'   },
    { n:'X',      c:'var(--c-green)'  },
    { n:'SHOP',   c:'var(--c-amber)'  },
    { n:'DB',     c:'var(--c-violet)' },
    { n:'SMS',    c:'var(--c-rose)'   },
    { n:'YT',     c:'var(--c-cyan)'   },
  ];
  pips.innerHTML = apis.map(a =>
    `<span style="display:inline-flex;align-items:center;gap:4px;font-family:var(--font-mono);font-size:.6rem;color:rgba(255,255,255,.3);">
      <span style="width:5px;height:5px;border-radius:50%;background:${a.c};box-shadow:0 0 5px ${a.c};display:inline-block;"></span>
      ${a.n}
    </span>`
  ).join('');
})();

// ── kbd shortcut: R = refresh geo ───────────────────────
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'g') NX.$('#geo-btn')?.click();
});

// ── Console greeting ────────────────────────────────────
console.log('%cNEXUS DASHBOARD', 'color:#22d3ee;font-family:monospace;font-size:16px;font-weight:bold;');
console.log('%c6 APIs · Tailwind CDN · Dark UI', 'color:#475569;font-family:monospace;font-size:11px;');
