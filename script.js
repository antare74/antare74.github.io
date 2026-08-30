/* =============================================================
   Aris Wahyudiyanto — portfolio interactions
   ============================================================= */
(function () {
  "use strict";

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  $("#year").textContent = new Date().getFullYear();

  /* ---------- Theme toggle ---------- */
  const root = document.documentElement;
  const themeIcon = $("#themeIcon");
  const applyTheme = (t) => {
    root.setAttribute("data-theme", t);
    themeIcon.textContent = t === "dark" ? "☾" : "☀";
    root.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      t === "dark" ? "#0a0a0c" : "#fbfbfd"
    );
  };
  let stored;
  try { stored = localStorage.getItem("theme"); } catch (e) { /* ignore */ }
  applyTheme(stored || "dark");
  $("#themeToggle").addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
  });

  /* ---------- Mobile nav ---------- */
  const navToggle = $("#navToggle");
  const navLinks = $("#navLinks");
  const closeNav = () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  };
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks.addEventListener("click", (e) => {
    if (e.target.tagName === "A") closeNav();
  });

  /* ---------- Nav: scrolled state + active link ---------- */
  const nav = $("#nav");
  const sections = $$("main section[id]");
  const linkFor = {};
  $$('.nav-links a[href^="#"]').forEach((a) => (linkFor[a.getAttribute("href").slice(1)] = a));

  const onScroll = () => {
    nav.classList.toggle("scrolled", window.scrollY > 8);
    let current = "";
    const mid = window.scrollY + window.innerHeight * 0.35;
    for (const sec of sections) {
      if (sec.offsetTop <= mid) current = sec.id;
    }
    $$(".nav-links a").forEach((a) => a.classList.remove("active"));
    if (linkFor[current]) linkFor[current].classList.add("active");
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mouse spotlight ---------- */
  if (!prefersReduced && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      root.style.setProperty("--mx", e.clientX + "px");
      root.style.setProperty("--my", e.clientY + "px");
    }, { passive: true });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Typewriter role line ---------- */
  const typed = $("#typed");
  if (typed) {
    const roles = [
      "> Laravel & PHP APIs",
      "> Go micro-services",
      "> Vue on the frontend",
      "> shipping open-source packages",
    ];
    if (prefersReduced) {
      typed.textContent = roles[0];
    } else {
      let ri = 0, ci = 0, deleting = false;
      const tick = () => {
        const word = roles[ri];
        typed.textContent = word.slice(0, ci);
        if (!deleting && ci < word.length) {
          ci++;
        } else if (!deleting && ci === word.length) {
          deleting = true;
          return setTimeout(tick, 1800);
        } else if (deleting && ci > 0) {
          ci--;
        } else {
          deleting = false;
          ri = (ri + 1) % roles.length;
        }
        setTimeout(tick, deleting ? 35 : 65);
      };
      tick();
    }
  }

  /* ---------- Back to top ---------- */
  $("#toTop").addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
  );

  /* ---------- GitHub data (repos + stats) ---------- */
  const grid = $("#projectsGrid");
  const langIcon = () =>
    `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>`;
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const renderRepos = (repos) => {
    const skip = new Set(["antare74.github.io", "antare74", "response-formatter"]);
    const picks = repos
      .filter((r) => !r.fork && !r.archived && !skip.has(r.name) && (r.description || r.stargazers_count))
      .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at))
      .slice(0, 4);

    for (const r of picks) {
      const el = document.createElement("article");
      el.className = "project reveal in";
      el.innerHTML = `
        <div class="project-top">
          <div class="project-icon">${langIcon(r.language)}</div>
          <div class="project-meta">
            ${r.stargazers_count ? `<span>★ ${r.stargazers_count}</span>` : ""}
            ${r.language ? `<span>${esc(r.language)}</span>` : ""}
          </div>
        </div>
        <h3>${esc(r.name)}</h3>
        <p>${esc(r.description || "No description provided yet.")}</p>
        <div class="project-links">
          <a href="${esc(r.html_url)}" target="_blank" rel="noopener">
            View repo
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M7 17 17 7M9 7h8v8"/>
            </svg>
          </a>
          ${r.homepage ? `<a href="${esc(r.homepage)}" target="_blank" rel="noopener">Live</a>` : ""}
        </div>`;
      grid.appendChild(el);
    }
  };

  const setStats = ({ repos = null, followers = null, stars = null }) => {
    if (repos != null) {
      $("#repoCount").textContent = repos;
      $("#statRepos").textContent = repos;
    }
    if (followers != null) $("#statFollowers").textContent = followers;
    if (stars != null) $("#statStars").textContent = stars;
  };

  fetch("https://api.github.com/users/antare74")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((u) => setStats({ repos: u.public_repos, followers: u.followers }))
    .catch(() => setStats({ repos: "–", followers: "–" }));

  fetch("https://api.github.com/users/antare74/repos?per_page=100&sort=pushed")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((repos) => {
      if (!Array.isArray(repos)) return;
      renderRepos(repos);
      const stars = repos.reduce((n, r) => n + (r.stargazers_count || 0), 0);
      setStats({ stars });
    })
    .catch(() => setStats({ stars: "–" }));
})();
