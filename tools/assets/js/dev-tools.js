/* =============================================================
   Dev Tools — Shared Runtime & Helpers (No build step)
   Exposes window.DT with utilities used by all tool pages.
   ============================================================= */

(function () {
  "use strict";

  const SCRIPT_SRC = document.currentScript ? document.currentScript.src : "";
  const BASE = SCRIPT_SRC ? new URL("../../", SCRIPT_SRC).href : "/tools/";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Theme Management ---------- */
  function initTheme() {
    const root = document.documentElement;
    let t = "dark";
    try {
      t = localStorage.getItem("dt-theme") || localStorage.getItem("theme") || "dark";
    } catch (e) {}
    root.dataset.theme = t;

    const btn = $("#dt-theme");
    if (btn) {
      const paint = () => (btn.textContent = root.dataset.theme === "dark" ? "☾" : "☀");
      paint();
      btn.onclick = () => {
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        root.dataset.theme = next;
        try {
          localStorage.setItem("dt-theme", next);
          localStorage.setItem("theme", next);
        } catch (e) {}
        paint();
      };
    }
  }

  /* ---------- Header Injection ---------- */
  function mountHeader(toolTitle) {
    if ($(".dt-header")) return;
    const h = document.createElement("header");
    h.className = "dt-header";
    const isHub = !toolTitle;

    h.innerHTML = `
      <div class="wrap">
        <a class="dt-brand" href="${BASE}">
          <span class="mark">DT</span>
          <span>Dev<span class="gradient-text">Tools</span></span>
        </a>
        <div class="dt-header-actions">
          ${isHub ? `
            <a class="dt-nav-link" href="../pdf-viewer/">PDF Tools</a>
            <a class="dt-nav-link" href="../">← Portfolio</a>
          ` : `
            <a class="dt-nav-link" href="${BASE}">← <span>All Tools</span></a>
          `}
          <button class="icon-btn" id="dt-theme" aria-label="Toggle theme" title="Toggle theme">☾</button>
        </div>
      </div>
    `;
    document.body.prepend(h);
    if (toolTitle) document.title = toolTitle + " — Dev Tools";
    initTheme();
  }

  /* ---------- Toast Notification ---------- */
  let toastEl;
  function toast(msg, isErr = false) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "dt-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = (isErr ? "⚠️ " : "✓ ") + msg;
    toastEl.style.color = isErr ? "var(--err)" : "var(--bg)";
    toastEl.style.background = isErr ? "var(--surface-3)" : "var(--text)";
    toastEl.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------- Clipboard Copy ---------- */
  async function copyText(text, successMsg = "Copied to clipboard!") {
    if (!text && text !== 0) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(String(text));
      } else {
        const ta = document.createElement("textarea");
        ta.value = String(text);
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      toast(successMsg);
      return true;
    } catch (err) {
      console.error("Copy failed:", err);
      toast("Failed to copy", true);
      return false;
    }
  }

  /* ---------- File Download ---------- */
  function downloadFile(data, filename, mimeType = "text/plain;charset=utf-8") {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* ---------- Cryptographically Secure Random Helpers ---------- */
  function randomBytes(length) {
    const arr = new Uint8Array(length);
    crypto.getRandomValues(arr);
    return arr;
  }

  function randomInt(min, max) {
    const range = max - min + 1;
    if (range <= 0) return min;
    const maxSafe = Math.floor(0xffffffff / range) * range;
    const arr = new Uint32Array(1);
    let val;
    do {
      crypto.getRandomValues(arr);
      val = arr[0];
    } while (val >= maxSafe);
    return min + (val % range);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  }

  /* ---------- Lazy Loader for External / Vendor Scripts ---------- */
  const loadedScripts = new Map();
  function loadScript(url) {
    if (loadedScripts.has(url)) return loadedScripts.get(url);
    const p = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => res(window);
      s.onerror = (e) => rej(new Error("Failed to load script: " + url));
      document.head.appendChild(s);
    });
    loadedScripts.set(url, p);
    return p;
  }

  /* ---------- Export Global ---------- */
  window.DT = {
    $,
    $$,
    BASE,
    initTheme,
    mountHeader,
    toast,
    copyText,
    downloadFile,
    randomBytes,
    randomInt,
    escapeHtml,
    formatBytes,
    loadScript,
  };
})();
