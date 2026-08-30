/* =============================================================
   PDF Tools — shared runtime (no build step)
   Exposes window.PT with helpers used by every tool page.
   ============================================================= */
(function () {
  "use strict";

  const SCRIPT_SRC = document.currentScript.src;
  const BASE = new URL("../../", SCRIPT_SRC).href; // -> .../pdf-viewer/

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- theme ---------- */
  function initTheme() {
    const root = document.documentElement;
    let t = "dark";
    try { t = localStorage.getItem("pt-theme") || "dark"; } catch (e) {}
    root.dataset.theme = t;
    const btn = $("#pt-theme");
    if (btn) {
      const moonSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
      const sunSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
      const paint = () => (btn.innerHTML = root.dataset.theme === "dark" ? moonSvg : sunSvg);
      paint();
      btn.addEventListener("click", () => {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try { localStorage.setItem("pt-theme", root.dataset.theme); } catch (e) {}
        paint();
      });
    }
  }

  /* ---------- header injection (dynamic navbar) ---------- */
  const SITE = new URL("../", BASE).href; // -> site root

  function mountHeader(title) {
    if ($(".pt-header")) return;
    const menu = [
      { label: "Portfolio", href: SITE },
      { label: "Dev Tools", href: SITE + "tools/" },
      { label: "PDF Tools", href: BASE, active: true },
    ];
    const links = menu
      .map((m) => '<a href="' + m.href + '"' + (m.active ? ' class="active" aria-current="page"' : "") + ">" + m.label + "</a>")
      .join("");
    const burger = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';

    const h = document.createElement("header");
    h.className = "pt-header";
    h.innerHTML =
      '<div class="wrap">' +
      '<a class="pt-brand" href="' + BASE + '"><span class="mark">PT</span><span>PDF<span class="gradient-text">Tools</span></span></a>' +
      '<nav class="pt-nav" id="ptNav">' + links + "</nav>" +
      '<div class="pt-header-actions">' +
      '<button class="icon-btn" id="pt-theme" aria-label="Toggle theme" title="Toggle theme"></button>' +
      '<button class="icon-btn pt-burger" id="ptBurger" aria-label="Menu" aria-expanded="false">' + burger + "</button>" +
      "</div></div>";
    document.body.prepend(h);
    if (title) document.title = title + " — PDF Tools";

    const nav = $("#ptNav"), burgerBtn = $("#ptBurger");
    const close = () => { nav.classList.remove("open"); burgerBtn.setAttribute("aria-expanded", "false"); };
    burgerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = nav.classList.toggle("open");
      burgerBtn.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    document.addEventListener("click", (e) => { if (!h.contains(e.target)) close(); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

    initTheme();
  }

  /* ---------- toast ---------- */
  let toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "pt-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------- misc ---------- */
  const fmtSize = (b) => {
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    return (b / 1048576).toFixed(2) + " MB";
  };

  const readArrayBuffer = (file) =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.readAsArrayBuffer(file);
    });

  const readDataURL = (file) =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.readAsDataURL(file);
    });

  function download(data, filename, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function setBusy(btn, on) {
    if (!btn) return;
    btn.disabled = on;
    btn.classList.toggle("busy", on);
  }

  function status(el, msg, kind) {
    if (!el) return;
    el.textContent = msg || "";
    el.className = "status" + (kind ? " " + kind : "");
  }

  /* Parse "1-3,5,8-10" (1-based, inclusive) -> array of 0-based indices, clamped to [0,max-1]. */
  function parsePages(str, total) {
    const out = [];
    const seen = new Set();
    (str || "").split(",").forEach((part) => {
      part = part.trim();
      if (!part) return;
      let m;
      if ((m = part.match(/^(\d+)\s*-\s*(\d+)$/))) {
        let a = +m[1], b = +m[2];
        if (a > b) [a, b] = [b, a];
        for (let i = a; i <= b; i++) push(i);
      } else if ((m = part.match(/^(\d+)\s*-\s*$/))) {
        for (let i = +m[1]; i <= total; i++) push(i);
      } else if ((m = part.match(/^-\s*(\d+)$/))) {
        for (let i = 1; i <= +m[1]; i++) push(i);
      } else if ((m = part.match(/^\d+$/))) {
        push(+part);
      }
    });
    function push(oneBased) {
      const idx = oneBased - 1;
      if (idx >= 0 && idx < total && !seen.has(idx)) {
        seen.add(idx);
        out.push(idx);
      }
    }
    return out;
  }

  /* ---------- drag & drop wiring ---------- */
  function dropzone(zone, opts) {
    opts = opts || {};
    const input = document.createElement("input");
    input.type = "file";
    input.hidden = true;
    if (opts.accept) input.accept = opts.accept;
    if (opts.multiple) input.multiple = true;
    zone.appendChild(input);

    const emit = (list) => {
      const arr = [...list].filter((f) => f && f.size >= 0);
      if (arr.length) opts.onFiles(opts.multiple ? arr : [arr[0]]);
      input.value = "";
    };
    const open = () => input.click();

    zone.setAttribute("tabindex", "0");
    zone.setAttribute("role", "button");
    zone.addEventListener("click", open);
    zone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    input.addEventListener("change", () => emit(input.files));
    ["dragover", "dragenter"].forEach((ev) =>
      zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add("drag"); })
    );
    ["dragleave", "dragend"].forEach((ev) =>
      zone.addEventListener(ev, () => zone.classList.remove("drag"))
    );
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("drag");
      if (e.dataTransfer && e.dataTransfer.files.length) emit(e.dataTransfer.files);
    });
  }

  /* Render a reorderable / removable file list. */
  function renderChips(container, files, opts) {
    opts = opts || {};
    container.innerHTML = "";
    files.forEach((file, i) => {
      const row = document.createElement("div");
      row.className = "filechip";
      let ord = "";
      if (opts.reorder && files.length > 1) {
        ord =
          '<span class="ord">' +
          '<button data-up="' + i + '" aria-label="Move up"' + (i === 0 ? " disabled" : "") + ">▲</button>" +
          '<button data-down="' + i + '" aria-label="Move down"' + (i === files.length - 1 ? " disabled" : "") + ">▼</button>" +
          "</span>";
      }
      row.innerHTML =
        ord +
        '<span class="name">' + escapeHtml(file.name) + "</span>" +
        '<span class="sz">' + fmtSize(file.size) + "</span>" +
        (opts.onRemove ? '<button data-rm="' + i + '" aria-label="Remove">✕</button>' : "");
      container.appendChild(row);
    });
    container.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.rm != null && opts.onRemove) opts.onRemove(+b.dataset.rm);
      else if (b.dataset.up != null && opts.onReorder) opts.onReorder(+b.dataset.up, +b.dataset.up - 1);
      else if (b.dataset.down != null && opts.onReorder) opts.onReorder(+b.dataset.down, +b.dataset.down + 1);
    };
  }

  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- lazy library loaders ---------- */
  const _scripts = {};
  function loadScript(src) {
    return _scripts[src] || (_scripts[src] = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = res;
      s.onerror = () => rej(new Error("Failed to load " + src));
      document.head.appendChild(s);
    }));
  }

  async function pdfLib() {
    if (!window.PDFLib)
      await loadScript("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js");
    return window.PDFLib;
  }
  async function jsZip() {
    if (!window.JSZip)
      await loadScript("https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js");
    return window.JSZip;
  }
  async function pdfjs() {
    if (!window.pdfjsLib) await loadScript(BASE + "assets/js/build/pdf.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + "assets/js/build/pdf.worker.min.js";
    return window.pdfjsLib;
  }

  /* Render every page of a PDF to a canvas via pdf.js. cb(canvas, pageNo, total). */
  async function renderPdfPages(arrayBuffer, scale, cb) {
    const lib = await pdfjs();
    const doc = await lib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: canvas.getContext("2d"), viewport: viewport }).promise;
      await cb(canvas, n, doc.numPages);
      page.cleanup();
    }
    doc.destroy();
  }

  const canvasToBlob = (canvas, type, quality) =>
    new Promise((res) => canvas.toBlob(res, type, quality));

  /* ---------- preview helpers ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";

  async function openDoc(arrayBuffer) {
    const lib = await pdfjs();
    // clone: pdf.js may neuter the backing buffer
    return lib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
  }

  async function renderPageCanvas(doc, pageNo, maxW) {
    const page = await doc.getPage(pageNo);
    const unit = page.getViewport({ scale: 1 });
    const scale = Math.max(0.2, Math.min(maxW / unit.width, 3));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    page.cleanup();
    return { canvas, pdfW: unit.width, pdfH: unit.height, baseRotation: unit.rotation || 0 };
  }

  /* A page preview with a coordinate-accurate SVG overlay (viewBox in PDF points,
     y already flipped so callers work in PDF space: origin bottom-left). */
  function previewStage(container) {
    container.innerHTML = '<div class="pv-loading">Loading preview…</div>';
    const wrap = document.createElement("div");
    wrap.className = "pv-wrap";
    const rot = document.createElement("div");
    rot.className = "pv-rot";
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("class", "pv-overlay");
    svg.setAttribute("preserveAspectRatio", "none");
    let info = null;

    const api = {
      svg,
      get info() { return info; },
      /* draw in PDF coords; y measured from the bottom */
      rect(x, y, w, h, attrs) { return el("rect", Object.assign({ x, y: info.pdfH - y - h, width: w, height: h }, attrs)); },
      text(str, x, y, attrs) { return el("text", Object.assign({ x, y: info.pdfH - y }, attrs), str); },
      clear() { svg.innerHTML = ""; },
      setRotation(deg) { rot.style.transform = "rotate(" + (deg || 0) + "deg)"; },
      async show(arrayBuffer, pageNo) {
        const box = Math.max(240, Math.min(container.clientWidth || 460, 460));
        const doc = await openDoc(arrayBuffer);
        const r = await renderPageCanvas(doc, pageNo || 1, box);
        doc.destroy();
        info = r;
        rot.innerHTML = "";
        rot.appendChild(r.canvas);
        svg.setAttribute("viewBox", "0 0 " + r.pdfW + " " + r.pdfH);
        rot.appendChild(svg);
        wrap.innerHTML = "";
        wrap.appendChild(rot);
        container.innerHTML = "";
        container.appendChild(wrap);
        return r;
      },
    };
    function el(name, attrs, textContent) {
      const n = document.createElementNS(SVGNS, name);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (textContent != null) n.textContent = textContent;
      svg.appendChild(n);
      return n;
    }
    return api;
  }

  /* Thumbnail grid of every page. opts: {width, max, onClick(pageNo, figureEl)}. */
  async function thumbGrid(container, arrayBuffer, opts) {
    opts = opts || {};
    container.className = "thumb-grid";
    container.innerHTML = '<div class="pv-loading">Rendering pages…</div>';
    const doc = await openDoc(arrayBuffer);
    const max = opts.max || 80;
    const n = Math.min(doc.numPages, max);
    const frag = document.createDocumentFragment();
    for (let i = 1; i <= n; i++) {
      const { canvas } = await renderPageCanvas(doc, i, opts.width || 150);
      const fig = document.createElement("figure");
      fig.dataset.page = i;
      fig.appendChild(canvas);
      const cap = document.createElement("figcaption");
      cap.textContent = i;
      fig.appendChild(cap);
      if (opts.onClick) {
        fig.style.cursor = "pointer";
        fig.addEventListener("click", () => opts.onClick(i, fig));
      }
      frag.appendChild(fig);
    }
    container.innerHTML = "";
    container.appendChild(frag);
    if (doc.numPages > n) {
      const d = document.createElement("div");
      d.className = "note";
      d.textContent = "+ " + (doc.numPages - n) + " more page(s) not shown";
      container.appendChild(d);
    }
    doc.destroy();
  }

  /* First page of each file, as a labelled thumbnail row. */
  async function fileThumbs(container, files) {
    container.className = "thumb-grid";
    container.innerHTML = files.length ? '<div class="pv-loading">Rendering…</div>' : "";
    const frag = document.createDocumentFragment();
    for (const f of files) {
      const fig = document.createElement("figure");
      try {
        const doc = await openDoc(await f.arrayBuffer());
        const { canvas } = await renderPageCanvas(doc, 1, 150);
        doc.destroy();
        fig.appendChild(canvas);
      } catch (e) {
        const d = document.createElement("div");
        d.className = "pv-loading";
        d.textContent = "no preview";
        fig.appendChild(d);
      }
      const cap = document.createElement("figcaption");
      cap.textContent = f.name.length > 18 ? f.name.slice(0, 16) + "…" : f.name;
      fig.appendChild(cap);
      frag.appendChild(fig);
    }
    container.innerHTML = "";
    container.appendChild(frag);
  }

  window.PT = {
    BASE, $, $$, mountHeader, toast, fmtSize, readArrayBuffer, readDataURL,
    download, setBusy, status, parsePages, dropzone, renderChips, escapeHtml,
    loadScript, pdfLib, jsZip, pdfjs, renderPdfPages, canvasToBlob,
    previewStage, thumbGrid, fileThumbs, openDoc,
  };
})();
