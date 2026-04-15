/* modules/core.js — utilities, toast, clock */
'use strict';

// ── Toast ────────────────────────────────────────────────
const Toast = (() => {
  let root;
  function init() { root = document.getElementById('toast-root'); }

  function show(msg, type = 'info', ms = 3600) {
    if (!root) init();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const ico = { ok:'✓', err:'✕', info:'ℹ' };
    el.innerHTML = `<span>${ico[type]||'•'}</span><span>${msg}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.animation = 'toastOut .25s ease forwards';
      setTimeout(() => el.remove(), 260);
    }, ms);
  }
  return { show };
})();

// ── Clock ────────────────────────────────────────────────
function tickClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const n = new Date();
  const p = v => String(v).padStart(2,'0');
  el.textContent = `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
}
setInterval(tickClock, 1000);
tickClock();

// ── Helpers ──────────────────────────────────────────────
const $ = (s, c=document) => c.querySelector(s);
const $$ = (s, c=document) => [...c.querySelectorAll(s)];

function esc(s='') {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function numK(n) {
  n = +n||0;
  if (n >= 1e6) return (n/1e6).toFixed(1)+'M';
  if (n >= 1e3) return (n/1e3).toFixed(1)+'k';
  return String(n);
}

function ago(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60)    return s+'s';
  if (s < 3600)  return Math.floor(s/60)+'m';
  if (s < 86400) return Math.floor(s/3600)+'h';
  return Math.floor(s/86400)+'d';
}

function loadStart(btn) {
  if(!btn) return;
  btn._html = btn.innerHTML;
  btn.innerHTML = '<span class="spinner"></span>';
  btn.disabled = true;
}
function loadEnd(btn) {
  if(!btn) return;
  btn.innerHTML = btn._html || btn.innerHTML;
  btn.disabled = false;
}

async function getJSON(url, opts={}) {
  const r = await fetch(url, { ...opts, headers:{'Content-Type':'application/json',...opts.headers} });
  if (!r.ok) throw new Error('HTTP '+r.status);
  return r.json();
}

window.NX = { Toast, $, $$, esc, numK, ago, loadStart, loadEnd, getJSON };
