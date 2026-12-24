/* ══════════════════════════════════════════════════════════════════════════
   r00tSid // Portfolio v2.0 — script.js
   Vanilla JS. No trackers. No build step.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  /* ── Toast ───────────────────────────────────────────────────────────── */
  const toastEl = $("#toast");
  let toastTimer = null;
  function toast(html, ms) {
    if (!toastEl) return;
    toastEl.innerHTML = html;
    toastEl.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), ms || 2600);
  }

  /* ── Theme ────────────────────────────────────────────────────────────── */
  const THEMES = ["green", "amber", "ice", "blood"];
  function setTheme(name) {
    const t = THEMES.includes(name) ? name : "green";
    root.dataset.theme = t;
    try { localStorage.setItem("r00tsid-theme", t); } catch (e) {}
    document.dispatchEvent(new CustomEvent("themechange", { detail: t }));
    return t;
  }

  /* ── Sound ───────────────────────────────────────────────────────────── */
  let soundOn = false;
  let audioCtx = null;
  try { soundOn = localStorage.getItem("r00tsid-sound") === "1"; } catch (e) {}
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function blip(freq, dur, type, gainVal) {
    if (!soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq || 720, ctx.currentTime);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(gainVal || 0.022, ctx.currentTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.045));
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + (dur || 0.045) + 0.03);
    } catch (e) {}
  }
  function setSound(on, silent) {
    soundOn = !!on;
    root.classList.toggle("sound-on", soundOn);
    const toggle = $("#soundToggle");
    if (toggle) toggle.setAttribute("aria-pressed", String(soundOn));
    try { localStorage.setItem("r00tsid-sound", soundOn ? "1" : "0"); } catch (e) {}
    if (!silent && soundOn) blip(880, 0.06, "triangle", 0.03);
    return soundOn;
  }
  const soundToggle = $("#soundToggle");
  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      setSound(!soundOn);
      toast(soundOn ? "Interface sound <b>enabled</b>" : "Interface sound <b>muted</b>", 1500);
    });
  }
  setSound(soundOn, true);

  /* subtle click blips on interactive elements */
  document.addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest("button, a, .btn, .hint, .filter, .social, .nav__link")) {
      blip(640, 0.03, "triangle", 0.012);
    }
  }, true);

  /* ── Boot sequence ───────────────────────────────────────────────────── */
  const boot = $("#boot");
  function finishBoot() {
    if (root.classList.contains("boot-done")) return;
    root.classList.add("boot-done");
    if (boot) boot.classList.add("is-done");
    try { sessionStorage.setItem("r00tsid-booted", "1"); } catch (e) {}
    document.dispatchEvent(new CustomEvent("bootdone"));
    setTimeout(() => {
      root.classList.add("boot-skip");
      if (boot) boot.setAttribute("aria-hidden", "true");
    }, 700);
  }
  function runBoot() {
    if (!boot) { finishBoot(); return; }
    if (root.classList.contains("boot-skip") || reduceMotion) { finishBoot(); return; }
    const lines = $$("#bootLines p");
    const bar = $("#bootBar");
    let i = 0;
    let skipped = false;
    let timer = null;
    lines.forEach((l) => l.classList.remove("is-on"));
    const onKey = () => skip();
    const onPointer = () => skip();
    function skip() {
      if (skipped) return;
      skipped = true;
      cleanup();
      lines.forEach((l) => l.classList.add("is-on"));
      if (bar) bar.style.width = "100%";
      setTimeout(finishBoot, 200);
    }
    function cleanup() {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
      if (timer) clearTimeout(timer);
    }
    function step() {
      if (skipped) return;
      if (i < lines.length) {
        lines[i].classList.add("is-on");
        if (bar) bar.style.width = Math.round(((i + 1) / lines.length) * 100) + "%";
        blip(520 + i * 45, 0.028, "square", 0.01);
        i++;
        timer = setTimeout(step, i <= 2 ? 300 : 210 + Math.random() * 130);
      } else {
        cleanup();
        timer = setTimeout(finishBoot, 420);
      }
    }
    window.addEventListener("keydown", onKey, { once: true });
    window.addEventListener("pointerdown", onPointer, { once: true });
    timer = setTimeout(step, 240);
    /* hard safety net */
    setTimeout(() => { if (!root.classList.contains("boot-done")) { cleanup(); finishBoot(); } }, 5200);
  }

  /* ── Custom cursor (pointer:fine only) ───────────────────────────────── */
  function initCursor() {
    const cur = $("#cursor");
    if (!cur || !finePointer || reduceMotion) return;
    root.classList.add("has-cursor");
    const dot = cur.querySelector(".cursor__dot");
    const ring = cur.querySelector(".cursor__ring");
    let mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my, active = false;
    const hoverSel = "a, button, input, textarea, select, label, .hint, .filter, .op-card, .project-card, .arsenal-card, .terminal, .social, .copy-btn, .tl-item, .cert, [role=button]";
    window.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      if (!active) { active = true; cur.classList.add("is-active"); rx = mx; ry = my; }
      dot.style.transform = "translate(" + mx + "px," + my + "px)";
    }, { passive: true });
    document.addEventListener("mouseleave", () => { active = false; cur.classList.remove("is-active"); });
    document.addEventListener("mouseenter", () => { if (!active) { active = true; cur.classList.add("is-active"); } });
    window.addEventListener("mousedown", () => cur.classList.add("is-down"), { passive: true });
    window.addEventListener("mouseup", () => cur.classList.remove("is-down"), { passive: true });
    document.addEventListener("mouseover", (e) => {
      if (e.target && e.target.closest && e.target.closest(hoverSel)) cur.classList.add("is-hover");
    });
    document.addEventListener("mouseout", (e) => {
      if (!active) return;
      const rel = e.relatedTarget;
      if (rel && rel.closest && rel.closest(hoverSel)) return;
      cur.classList.remove("is-hover");
    });
    (function loop() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = "translate(" + rx.toFixed(2) + "px," + ry.toFixed(2) + "px)";
      requestAnimationFrame(loop);
    })();
  }
  initCursor();

  /* ── Matrix rain canvas ───────────────────────────────────────────────── */
  function initMatrix() {
    const canvas = $("#matrix");
    if (!canvas) return { isOn: () => false, set: () => {}, toggle: () => false };
    const ctx = canvas.getContext("2d");
    if (!ctx) return { isOn: () => false, set: () => {}, toggle: () => false };
    const chars = "アカサタナハマヤラワ0123456789$#@%&*+=<>/\\|ABCDEFabcdef";
    let w = 0, h = 0, cols = 0, drops = [], fontSize = 15;
    let rafId = 0, last = 0, visible = true, running = !reduceMotion;
    let accent = "0, 255, 159", bgRgb = "4, 8, 6";
    function readColors() {
      const cs = getComputedStyle(root);
      const a = (cs.getPropertyValue("--accent-rgb") || "").trim();
      const b = (cs.getPropertyValue("--bg-rgb") || "").trim();
      if (a) accent = a;
      if (b) bgRgb = b;
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fontSize = w < 640 ? 12 : 15;
      cols = Math.ceil(w / fontSize) + 1;
      drops = Array.from({ length: cols }, () => Math.random() * -48);
      ctx.fillStyle = "rgb(" + bgRgb + ")";
      ctx.fillRect(0, 0, w, h);
    }
    function draw(ts) {
      if (!running) { rafId = 0; return; }
      rafId = requestAnimationFrame(draw);
      if (!visible) return;
      if (ts - last < 34) return;
      last = ts;
      ctx.fillStyle = "rgba(" + bgRgb + ", 0.14)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = fontSize + 'px "JetBrains Mono", monospace';
      ctx.textBaseline = "top";
      for (let i = 0; i < cols; i++) {
        const x = i * fontSize;
        const y = drops[i] * fontSize;
        const ch = chars.charAt(Math.floor(Math.random() * chars.length));
        if (Math.random() > 0.9) {
          ctx.fillStyle = "rgba(" + accent + ", 0.95)";
          ctx.shadowColor = "rgba(" + accent + ", 0.85)";
          ctx.shadowBlur = 9;
        } else {
          ctx.fillStyle = "rgba(" + accent + ", " + (0.3 + Math.random() * 0.45).toFixed(2) + ")";
          ctx.shadowBlur = 0;
        }
        ctx.fillText(ch, x, y);
        ctx.shadowBlur = 0;
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        else drops[i] += 0.42;
      }
    }
    function setOn(v) {
      running = !!v;
      canvas.classList.toggle("is-off", !running);
      if (!running) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        ctx.clearRect(0, 0, w, h);
      } else {
        readColors();
        resize();
        if (!rafId) { last = 0; rafId = requestAnimationFrame(draw); }
      }
    }
    readColors();
    resize();
    if (running) rafId = requestAnimationFrame(draw);
    else canvas.classList.add("is-off");
    window.addEventListener("resize", () => { if (running) { resize(); } }, { passive: true });
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; last = 0; });
    document.addEventListener("themechange", () => {
      readColors();
      if (running) {
        ctx.fillStyle = "rgb(" + bgRgb + ")";
        ctx.fillRect(0, 0, w, h);
      }
    });
    return {
      isOn: () => running,
      set: setOn,
      toggle: () => { setOn(!running); return running; }
    };
  }
  const matrix = initMatrix();

  /* ── HUD clock / uptime / year ───────────────────────────────────────── */
  const hudYear = $("#hudYear");
  const year = $("#year");
  const sessionStart = performance.now();
  const uptimeEl = $("#uptime");
  const clockEl = $("#hudClock");
  let istFmt = null;
  try {
    istFmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    });
  } catch (e) { istFmt = null; }
  function hudTick() {
    const now = new Date();
    if (hudYear) hudYear.textContent = String(now.getFullYear());
    if (year) year.textContent = String(now.getFullYear());
    if (uptimeEl) {
      const s = Math.floor((performance.now() - sessionStart) / 1000);
      const hh = String(Math.floor(s / 3600)).padStart(2, "0");
      const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      uptimeEl.textContent = hh + ":" + mm + ":" + ss;
    }
    if (clockEl) clockEl.textContent = istFmt ? istFmt.format(now) : now.toLocaleTimeString("en-GB", { hour12: false });
  }
  hudTick();
  setInterval(hudTick, 1000);

  /* ── Header / scroll progress / fab / active nav ─────────────────────── */
  const header = $("#siteHeader");
  const scrollBar = $("#scrollBar");
  const fab = $("#fabTerminal");
  function onScroll() {
    const y = window.scrollY || root.scrollTop || 0;
    if (header) header.classList.toggle("is-scrolled", y > 24);
    const max = Math.max(1, root.scrollHeight - window.innerHeight);
    if (scrollBar) scrollBar.style.width = clamp((y / max) * 100, 0, 100) + "%";
    if (fab) fab.classList.toggle("is-visible", y > window.innerHeight * 0.72);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  const navLinks = $$(".nav__link");
  const sections = ["about", "arsenal", "shell", "ops", "projects", "path", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
      });
    }, { rootMargin: "-38% 0px -56% 0px", threshold: 0 });
    sections.forEach((s) => navIO.observe(s));
  }

  if (fab) {
    fab.addEventListener("click", () => {
      const shell = document.getElementById("shell");
      if (shell) shell.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      setTimeout(() => {
        const input = $("#termInput");
        if (input) input.focus({ preventScroll: true });
      }, reduceMotion ? 60 : 650);
    });
  }

  /* ── Mobile nav ──────────────────────────────────────────────────────── */
  const navToggle = $("#navToggle");
  const mobileNav = $("#mobileNav");
  const navBackdrop = $("#navBackdrop");
  let navOpen = false;
  function closeNav() {
    if (!navOpen) return;
    navOpen = false;
    if (navToggle) { navToggle.classList.remove("is-open"); navToggle.setAttribute("aria-expanded", "false"); navToggle.setAttribute("aria-label", "Open menu"); }
    if (mobileNav) mobileNav.classList.remove("is-open");
    if (navBackdrop) navBackdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => {
      if (mobileNav) mobileNav.hidden = true;
      if (navBackdrop) navBackdrop.hidden = true;
    }, 380);
  }
  function openNav() {
    navOpen = true;
    if (navToggle) { navToggle.classList.add("is-open"); navToggle.setAttribute("aria-expanded", "true"); navToggle.setAttribute("aria-label", "Close menu"); }
    if (mobileNav) mobileNav.hidden = false;
    if (navBackdrop) navBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (mobileNav) mobileNav.classList.add("is-open");
      if (navBackdrop) navBackdrop.classList.add("is-open");
    }));
    const first = mobileNav && mobileNav.querySelector("a");
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 160);
  }
  if (navToggle) navToggle.addEventListener("click", () => (navOpen ? closeNav() : openNav()));
  if (navBackdrop) navBackdrop.addEventListener("click", closeNav);
  $$(".mobile-nav a").forEach((a) => a.addEventListener("click", closeNav));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(); });

  /* ── Reveal on scroll ────────────────────────────────────────────────── */
  function initReveal() {
    const els = $$(".reveal");
    if (!els.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    /* stagger cards */
    const staggerCollections = [
      ".arsenal-card", ".op-card", ".project-card", ".tl-item", ".cert",
      ".contact-item", ".hunt__tags span", ".filter"
    ];
    staggerCollections.forEach((sel) => {
      $$(sel).forEach((el, i) => {
        if (el.classList.contains("reveal")) el.style.setProperty("--d", Math.min(i, 6) * 65 + "ms");
      });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    els.forEach((el) => io.observe(el));
  }

  /* ── Typewriter roles ────────────────────────────────────────────────── */
  function initTypewriter() {
    const el = $("#typewriter");
    if (!el) return;
    const roles = [
      "Security Researcher",
      "Bug Bounty Hunter",
      "Supply-Chain Defender",
      "Python Toolsmith",
      "Technical Writer",
      "TryHackMe Top 6%"
    ];
    if (reduceMotion) { el.textContent = roles[0]; return; }
    let ri = 0, ci = 0, deleting = false;
    el.textContent = "";
    function tick() {
      const word = roles[ri];
      if (!deleting) {
        ci++;
        el.textContent = word.slice(0, ci);
        if (ci === word.length) { deleting = true; setTimeout(tick, 2100); return; }
        setTimeout(tick, 48 + Math.random() * 52);
      } else {
        ci--;
        el.textContent = word.slice(0, ci);
        if (ci === 0) { deleting = false; ri = (ri + 1) % roles.length; setTimeout(tick, 340); return; }
        setTimeout(tick, 24);
      }
    }
    setTimeout(tick, 650);
  }

  /* ── Scramble headings ───────────────────────────────────────────────── */
  function initScramble() {
    if (reduceMotion) return;
    const els = $$(".scramble");
    if (!els.length) return;
    const glyphs = "!<>-_/[]{}=+*^?#01";
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        scramble(en.target);
      });
    }, { threshold: 0.5 });
    els.forEach((el) => io.observe(el));

    function scramble(el) {
      const final = el.dataset.scramble || el.textContent;
      const len = final.length;
      const start = performance.now();
      const dur = Math.min(950, 420 + len * 16);
      function frame(now) {
        const t = clamp((now - start) / dur, 0, 1);
        const reveal = Math.floor(t * len);
        let out = "";
        for (let i = 0; i < len; i++) {
          const ch = final[i];
          if (ch === " ") { out += " "; continue; }
          if (i < reveal) out += ch;
          else out += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
        el.textContent = out;
        if (t < 1) requestAnimationFrame(frame);
        else el.textContent = final;
      }
      requestAnimationFrame(frame);
    }
  }

  /* ── Stat counters ───────────────────────────────────────────────────── */
  function initCounters() {
    const nums = $$("[data-count]");
    if (!nums.length) return;
    const animate = (el) => {
      const target = parseFloat(el.dataset.count || "0");
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      if (reduceMotion) { el.textContent = prefix + target + suffix; return; }
      const dur = 1600;
      const start = performance.now();
      function frame(now) {
        const t = clamp((now - start) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = prefix + Math.round(target * eased) + suffix;
        if (t < 1) requestAnimationFrame(frame);
        else el.textContent = prefix + target + suffix;
      }
      requestAnimationFrame(frame);
    };
    if (!("IntersectionObserver" in window)) { nums.forEach(animate); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { animate(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.55 });
    nums.forEach((n) => io.observe(n));
  }

  /* ── Boot done gate ──────────────────────────────────────────────────────
     Everything heavy on first paint waits for the boot overlay to finish.   */
  function startFx() {
    initReveal();
    initTypewriter();
    initScramble();
    initCounters();
  }
  if (root.classList.contains("boot-done")) startFx();
  else document.addEventListener("bootdone", startFx, { once: true });

  /* ── Console banner ────────────────────────────────────────────────────── */
  try {
    console.log(
      "%c r00tSid ",
      "background:#00ff9f;color:#020504;font-weight:800;font-size:22px;padding:6px 12px;border-radius:4px;font-family:'JetBrains Mono',monospace",
      "\n%cSidhanta Palei — Security Researcher\n%cType  sudo hire-me  in the interactive terminal.\n%cFound an issue here? Responsible disclosure → sidhant0703@gmail.com",
      "color:#00ff9f;font-size:15px;font-weight:700;font-family:'JetBrains Mono',monospace",
      "color:#8fffc9;font-size:13px;font-weight:600;font-family:'JetBrains Mono',monospace",
      "color:#6e9282;font-size:12px;font-family:'JetBrains Mono',monospace"
    );
  } catch (e) {}

  /* ── Run boot last ─────────────────────────────────────────────────────── */
  runBoot();

  /* ════════════════════════════════════════════════════════════════════════
     02 · Terminal, ops filters, copy/contact form, konami, github stats
     (appended in part 2 — same IIFE)
     ════════════════════════════════════════════════════════════════════════ */

  /* ── Terminal emulator ────────────────────────────────────────────────── */
  const termWindow = $("#terminalWindow");
  const termOut = $("#termOut");
  const termForm = $("#termForm");
  const termInput = $("#termInput");
  const termHints = $("#termHints");
  const history = [];
  let histPos = 0;
  let hadDraft = false;
  let draft = "";
  let hackRunning = false;

  const BANNER = String.raw`         ____  ____  __  _____ _     __
   _____/ __ \/ __ \/ /_/ ___/(_)___/ /
  / ___/ / / / / / / __/\__ \/ / __  /
 / /  / /_/ / /_/ / /_ ___/ / / /_/ /
/_/   \____/\____/\__//____/_/\__,_/`;

  const ACCESS_GRANTED = [
  '   _   ___ ___ ___ ___ ___    ___ ___    _   _  _ _____ ___ ___',
  '  /_\ / __/ __| __/ __/ __|  / __| _ \  /_\ | \| |_   _| __|   \\',
  ' / _ \ (_| (__| _|\__ \__ \ | (_ |   / / _ \| .` | | | | _|| |) |',
  '/_/ \_\___\___|___|___/___/  \___|_|_\/_/ \_\_|\_| |_| |___|___/'
].join('\n');

  const ADMIN_HELP_ROWS = [
    ["help", "show this list"],
    ["whoami", "who is behind the handle"],
    ["about", "30-second bio"],
    ["skills", "security &amp; dev arsenal"],
    ["ops", "acknowledged disclosures"],
    ["projects", "open-source builds"],
    ["experience", "roles &amp; timeline"],
    ["education", "degrees &amp; scores"],
    ["certs", "certifications"],
    ["contact", "email, phone, location"],
    ["socials", "all the links"],
    ["resume", "grab the PDF"],
    ["banner", "print the r00tSid banner"],
    ["neofetch", "system &amp; operator info"],
    ["ls / cat / pwd", "poke around the filesystem"],
    ["echo / date / uptime", "shell classics"],
    ["history", "recent commands"],
    ["theme", "green &middot; amber &middot; ice &middot; blood"],
    ["matrix", "toggle the background rain"],
    ["sound", "toggle interface blips"],
    ["nmap", "scan r00tsid.github.io"],
    ["sudo hire-me", "the good ending"],
    ["hack", "a very responsible demo"],
    ["coffee", "brew a cup"],
    ["clear", "wipe the screen"]
  ];

  function scrollTerm() {
    if (termOut) termOut.scrollTop = termOut.scrollHeight;
  }
  function raw(html, cls) {
    if (!termOut) return;
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.innerHTML = html;
    termOut.appendChild(d);
    scrollTerm();
    return d;
  }
  function line(html) {
    return raw(html, "term-line");
  }
  function addCmd(cmd) {
    if (!termOut) return;
    const row = document.createElement("div");
    row.className = "term-cmd";
    const p = document.createElement("span");
    p.className = "term-cmd__prompt";
    p.innerHTML = '<span class="tp-user">r00tSid</span><span class="tp-at">@</span><span class="tp-host">sec</span><span class="tp-colon">:</span><span class="tp-path">~</span><span class="tp-sigil">$</span>';
    const t = document.createElement("span");
    t.className = "term-cmd__text";
    t.textContent = cmd;
    row.appendChild(p);
    row.appendChild(t);
    termOut.appendChild(row);
    scrollTerm();
  }

  /* ── Output renderers ───────────────────────────────────────────────────── */
  const OUT = {
    help: () => {
      const rows = ADMIN_HELP_ROWS.map(([k, d]) =>
        '<span class="k">' + k + '</span><span class="v">' + d + '</span>').join("");
      return '<div class="term-line"><span class="term-heading">Available commands</span> <span class="term-dim">// technically everything that matters</span></div>'
        + '<div class="term-kv term-kv--wide">' + rows + '</div>'
        + '<div class="term-line term-dim">Tab to autocomplete &middot; &uarr;/&darr; for history &middot; Ctrl+L to clear &middot; everything runs in your browser</div>';
    },
    whoami: () =>
      '<div class="term-line"><span class="term-heading">Sidhanta Palei</span> <span class="term-dim">// alias</span> <span class="term-accent">r00tSid</span></div>'
      + '<div class="term-kv">'
      + '<span class="k">role</span><span class="v">Security Researcher &middot; Bug Bounty Hunter</span>'
      + '<span class="k">base</span><span class="v">Vadodara, Gujarat, India</span>'
      + '<span class="k">focus</span><span class="v">VAPT &middot; Web &amp; API Security &middot; Supply-Chain Security</span>'
      + '<span class="k">status</span><span class="v term-ok">open to full-time roles, internships &amp; freelance</span>'
      + '</div>',
    about: () =>
      '<div class="term-line"><span class="term-heading">// about r00tSid</span></div>'
      + '<div class="term-line">Cybersecurity undergrad at Parul University (CGPA 7.67/10) and independent researcher. I hunt access-control flaws, dependency confusion, leaked secrets and logic bugs — then help teams fix them.</div>'
      + '<div class="term-line">Acknowledged for <span class="term-strong">NASA</span>, <span class="term-strong">Samsung</span>, <span class="term-strong">Cloudflare</span>, <span class="term-strong">Microsoft</span> and the <span class="term-strong">Government of India</span>. <a class="term-link" href="#about">read the about section</a></div>',
    skills: () =>
      '<div class="term-line"><span class="term-heading">// arsenal</span> <span class="term-dim">// what I use daily</span></div>'
      + '<div class="term-kv">'
      + '<span class="k">offence</span><span class="v">VAPT &middot; Web &amp; API Security &middot; Threat Hunting &middot; Incident Triage &middot; Supply-Chain Security</span>'
      + '<span class="k">tools</span><span class="v">Burp Suite Pro &middot; Nmap &middot; Wireshark &middot; SQLmap &middot; Metasploit &middot; Nessus &middot; Splunk / ELK &middot; Git</span>'
      + '<span class="k">frameworks</span><span class="v">OWASP Top 10 &middot; MITRE ATT&amp;CK &middot; NIST CSF &middot; ISO/IEC 27001</span>'
      + '<span class="k">code</span><span class="v">Python &middot; Bash &middot; Java &middot; C &middot; SQL</span>'
      + '<span class="k">terrain</span><span class="v">Linux / Unix &middot; Windows Internals &middot; TCP/IP &middot; DNS &middot; AD basics &middot; Cryptography</span>'
      + '</div>',
    ops: () =>
      '<div class="term-line"><span class="term-heading">// disclosure log · 8 acknowledgements</span></div>'
      + '<ul class="term-list">'
      + '<li><span class="term-strong">NASA</span> <span class="term-dim">—</span> exposed Zotero API key → unauthorized write access <span class="term-badge">resolved</span></li>'
      + '<li><span class="term-strong">Government of India</span> <span class="term-dim">—</span> Delhi Trade &amp; Taxes portal, CVE-level flaw <span class="term-badge">NCIIPC</span></li>'
      + '<li><span class="term-strong">Cloudflare</span> <span class="term-dim">—</span> private npm package confusion, $975+ in bounties <span class="term-badge">rewarded</span></li>'
      + '<li><span class="term-strong">Microsoft</span> <span class="term-dim">—</span> supply-chain / dependency confusion <span class="term-badge">acknowledged</span></li>'
      + '<li><span class="term-strong">Samsung</span> <span class="term-dim">—</span> high-impact vulnerability <span class="term-badge">acknowledged</span></li>'
      + '<li><span class="term-strong">Inditex Group</span> <span class="term-dim">—</span> unauthenticated access to internal assets <span class="term-badge">acknowledged</span></li>'
      + '<li><span class="term-strong">Yuga Labs</span> <span class="term-dim">—</span> WAF bypass → DoS <span class="term-badge">acknowledged</span></li>'
      + '<li><span class="term-strong">Elisa OYJ</span> <span class="term-dim">—</span> WAF evasion → rate-limit + 403 bypass <span class="term-badge">acknowledged</span></li>'
      + '</ul>'
      + '<div class="term-line term-dim"><a class="term-link" href="#ops">open the full ops section</a> · all testing within responsible disclosure policy</div>',
    projects: () =>
      '<div class="term-line"><span class="term-heading">// open-source builds</span></div>'
      + '<ul class="term-list">'
      + '<li><span class="term-strong">PACO — Package Confuser</span> <span class="term-dim">//</span> Chrome extension for dependency confusion · <a class="term-link" href="https://github.com/r00tSid/PACO-Package-Confuser" target="_blank" rel="noopener noreferrer">view source</a> · Product Hunt featured</li>'
      + '<li><span class="term-strong">Sub-Enum</span> <span class="term-dim">//</span> CT-log + DNS brute-force subdomain enum · <a class="term-link" href="https://github.com/r00tSid/Sub-Enum" target="_blank" rel="noopener noreferrer">view source</a></li>'
      + '<li><span class="term-strong">MSINTERFACE Toolkit</span> <span class="term-dim">//</span> cipher utility + password auditor + endpoint monitor · <a class="term-link" href="https://github.com/r00tSid/MSINTERFACE" target="_blank" rel="noopener noreferrer">view source</a></li>'
      + '</ul>'
      + '<div class="term-line"><a class="term-link" href="https://github.com/r00tSid" target="_blank" rel="noopener noreferrer">more on github.com/r00tSid</a> <span class="term-dim">// 17 public repositories</span></div>',
    experience: () =>
      '<div class="term-line"><span class="term-heading">// experience</span></div>'
      + '<ul class="term-list">'
      + '<li><span class="term-strong">Freelance Security Researcher</span> <span class="term-dim">//</span> Jan 2023 — Present · bug bounty &amp; coordinated disclosure</li>'
      + '<li><span class="term-strong">Cyber Security Intern</span> <span class="term-dim">//</span> Jul–Aug 2024 · Msinterface Technologies — Python cipher utility, password strength auditor, endpoint monitor</li>'
      + '<li><span class="term-strong">Technical Writer — Medium</span> <span class="term-dim">//</span> Apr 2023 — Present</li>'
      + '<li><span class="term-strong">TryHackMe</span> <span class="term-dim">//</span> 60+ labs across privesc, network and web security — top 6% globally</li>'
      + '</ul>',
    education: () =>
      '<div class="term-line"><span class="term-heading">// education</span></div>'
      + '<div class="term-kv">'
      + '<span class="k">B.Tech</span><span class="v">Computer Science &amp; Engineering (Cybersecurity) — Parul University, Vadodara · May 2023 — May 2027 · <span class="term-ok">CGPA 7.67 / 10</span></span>'
      + '<span class="k">Senior</span><span class="v">Secondary — Science, Lions English School, Dadra &amp; Nagar Haveli · Mar 2022 — Mar 2023 · 67.20%</span>'
      + '</div>',
    certs: () =>
      '<div class="term-line"><span class="term-heading">// certifications</span></div>'
      + '<ul class="term-list">'
      + '<li><span class="term-strong">Cryptography &amp; Network Security</span> <span class="term-dim">//</span> NPTEL · Apr 2025</li>'
      + '<li><span class="term-strong">Short Course: Pen Testing</span> <span class="term-dim">//</span> IT Masters · Sep 2022</li>'
      + '<li><span class="term-strong">Android Bug Hunting</span> <span class="term-dim">//</span> EC-Council · Aug 2022</li>'
      + '<li><span class="term-strong">Ethical Hacking Essentials</span> <span class="term-dim">//</span> EC-Council · May 2022</li>'
      + '<li><span class="term-strong">210W-06 ICS Cybersecurity Threats</span> <span class="term-dim">//</span> CISA · Oct 2021</li>'
      + '</ul>',
    contact: () =>
      '<div class="term-line"><span class="term-heading">// contact</span> <span class="term-dim">// establish a secure channel</span></div>'
      + '<div class="term-kv">'
      + '<span class="k">email</span><span class="v"><a class="term-link" href="mailto:sidhant0703@gmail.com">sidhant0703@gmail.com</a></span>'
      + '<span class="k">phone</span><span class="v">+91 81400 14554</span>'
      + '<span class="k">location</span><span class="v">Vadodara, Gujarat, India</span>'
      + '</div>'
      + '<div class="term-line term-dim">open the form via the <a class="term-link" href="#contact">#contact section</a> or <a class="term-link" href="#contact">scroll the page</a></div>',
    socials: () =>
      '<div class="term-line"><span class="term-heading">// socials</span></div>'
      + '<ul class="term-list">'
      + '<li><a class="term-link" href="https://github.com/r00tSid" target="_blank" rel="noopener noreferrer">github.com/r00tSid</a> <span class="term-dim">// 17 repos · PACO · Sub-Enum</span></li>'
      + '<li><a class="term-link" href="https://www.linkedin.com/in/sidhanta-palei-58791323b" target="_blank" rel="noopener noreferrer">linkedin.com/in/sidhanta-palei-58791323b</a></li>'
      + '<li><a class="term-link" href="https://x.com/r00tSid" target="_blank" rel="noopener noreferrer">x.com/r00tSid</a></li>'
      + '<li><a class="term-link" href="https://medium.com/@sidhant0703" target="_blank" rel="noopener noreferrer">medium.com/@sidhant0703</a> <span class="term-dim">// write-ups</span></li>'
      + '<li><a class="term-link" href="https://tryhackme.com/p/SidhantaPalei" target="_blank" rel="noopener noreferrer">tryhackme.com/p/SidhantaPalei</a> <span class="term-dim">// top 6% globally</span></li>'
      + '</ul>',
    resume: () =>
      '<div class="term-line"><span class="term-ok">[ok]</span> resume located → <a class="term-link" href="assets/Sidhanta_Palei_Resume.pdf" target="_blank" rel="noopener">assets/Sidhanta_Palei_Resume.pdf</a></div>'
      + '<div class="term-line term-dim">opens in a new tab — feel free to download and vet it</div>',
    banner: () =>
      '<pre class="term-ascii">' + esc(BANNER) + '</pre>'
      + '<div class="term-line"><span class="term-heading">r00tSid</span> <span class="term-dim">//</span> offensive security, responsible disclosure, relentless curiosity</div>',
    neofetch: () =>
      '<pre class="term-ascii">' + esc(BANNER) + '</pre>'
      + '<div class="term-kv">'
      + '<span class="k">user</span><span class="v">r00tSid@sec</span>'
      + '<span class="k">os</span><span class="v">r00tsid.github.io · GitHub Pages</span>'
      + '<span class="k">shell</span><span class="v">zsh · vanilla JS · zero trackers</span>'
      + '<span class="k">theme</span><span class="v">' + esc(root.dataset.theme || "green") + '</span>'
      + '<span class="k">uptime</span><span class="v">' + esc(uptimeStr()) + '</span>'
      + '<span class="k">focus</span><span class="v">web &amp; API security &middot; supply chain &middot; privesc</span>'
      + '</div>',
    ls: () =>
      '<div class="term-line"><span class="term-accent">about.md</span>&nbsp;&nbsp;<span>arsenal.txt</span>&nbsp;&nbsp;<span>contact.txt</span>&nbsp;&nbsp;<span class="term-accent">ops.log</span>&nbsp;&nbsp;<span>path.log</span>&nbsp;&nbsp;<span class="term-accent">projects/</span>&nbsp;&nbsp;<span>resume.pdf</span>&nbsp;&nbsp;<span class="term-dim">secrets.enc</span></div>'
      + '<div class="term-line term-dim">7 entries, 1 encrypted file, 0 payloads left behind</div>',
    cd: () =>
      '<div class="term-line term-err">cd: permission denied — ~/secrets is behind a responsible disclosure policy</div>'
      + '<div class="term-line term-dim">anyway, this is a single-page portfolio — you are already at <span class="term-accent">~</span></div>',
    pwd: () => '<div class="term-line"><span class="term-strong">/home/r00tSid/portfolio</span></div>',
    date: () => '<div class="term-line">' + esc(new Date().toString()) + '</div>',
    uptime: () => '<div class="term-line">up <span class="term-accent">' + esc(uptimeStr()) + '</span></div>'
      + '<div class="term-line term-dim">load average: 0.13, 0.07, 0.02 — the usual portfolio noise</div>',
    history: () => {
      if (!history.length) return '<div class="term-line term-dim">No history yet — type something.</div>';
      const lines = history.map((h, i) =>
        '<div class="term-line"><span class="term-dim">' + String(i + 1).padStart(3, " ") + '&nbsp;</span>' + esc(h) + '</div>').join("");
      return '<div class="term-line term-dim">' + history.length + ' command(s) this session:</div>' + lines;
    },
    echo: (args) => {
      const text = args.join(" ");
      return text ? '<div class="term-line">' + esc(text) + '</div>' : '';
    },
    cat: (args) => {
      const file = (args[0] || "").toLowerCase();
      if (!file) return '<div class="term-line term-dim">usage: cat &lt;file&gt;</div>';
      const files = {
        "about.md": () => OUT.about(),
        "arsenal.txt": () => OUT.skills(),
        "contact.txt": () => OUT.contact(),
        "ops.log": () => OUT.ops(),
        "path.log": () => OUT.education(),
        "resume.pdf": () => '<div class="term-line term-dim">resume.pdf is a binary stream — use <span class="term-accent">resume</span> to open it.</div>',
        "secrets.enc": () => '<div class="term-line term-err">cat: secrets.enc: permission denied</div><div class="term-line term-dim">Responsible disclosure means there are no secrets lying around. Nice try.</div>'
      };
      if (files[file]) return files[file]();
      return '<div class="term-line term-err">cat: ' + esc(args[0]) + ': No such file or directory</div>'
        + '<div class="term-line term-dim">try <span class="term-accent">ls</span> to see what is here</div>';
    },
    nmap: () =>
      '<div class="term-line term-dim">Starting Nmap 7.95 ( https://nmap.org ) at ' + esc(new Date().toLocaleString("en-GB")) + '</div>'
      + '<div class="term-line">Nmap scan report for <span class="term-accent">r00tsid.github.io</span> (185.199.108.153)</div>'
      + '<div class="term-line">Host is up (0.021s latency).</div>'
      + '<div class="term-kv">'
      + '<span class="k">80/tcp</span><span class="v"><span class="term-ok">open</span> &middot; http &middot; redirects to https</span>'
      + '<span class="k">443/tcp</span><span class="v"><span class="term-ok">open</span> &middot; https &middot; GitHub Pages &middot; TLS 1.3</span>'
      + '<span class="k">1337/tcp</span><span class="v"><span class="term-ok">open</span> &middot; hire-me &middot; accepting applications</span>'
      + '<span class="k">22/tcp</span><span class="v"><span class="term-dim">filtered</span> &middot; ssh</span>'
      + '</div>'
      + '<div class="term-line term-dim">Service detection: r00tSid v2.0 &middot; JetBrains Mono &middot; vanilla JS &middot; zero trackers</div>',
    theme: (args) => {
      const name = (args[0] || "").toLowerCase();
      if (!name) {
        return '<div class="term-line"><span class="term-heading">// theme</span></div>'
          + '<div class="term-line">current: <span class="term-accent">' + esc(root.dataset.theme || "green") + '</span></div>'
          + '<div class="term-line term-dim">available: green &middot; amber &middot; ice &middot; blood &middot; usage: <span class="term-accent">theme &lt;name&gt;</span></div>';
      }
      if (THEMES.includes(name)) {
        setTheme(name);
        return '<div class="term-line"><span class="term-ok">[ok]</span> theme switched → <span class="term-accent">' + esc(name) + '</span></div>';
      }
      return '<div class="term-line term-err">theme: unknown variant "' + esc(name) + '"</div><div class="term-line term-dim">available: green &middot; amber &middot; ice &middot; blood</div>';
    },
    matrix: (args) => {
      const arg = (args[0] || "").toLowerCase();
      if (arg === "on" || arg === "off") {
        matrix.set(arg === "on");
        return '<div class="term-line"><span class="term-ok">[ok]</span> background matrix rain → <span class="term-accent">' + (arg === "on" ? "ON" : "OFF") + '</span></div>';
      }
      const on = matrix.toggle();
      return '<div class="term-line"><span class="term-ok">[ok]</span> background matrix rain → <span class="term-accent">' + (on ? "ON" : "OFF") + '</span></div>';
    },
    sound: (args) => {
      const arg = (args[0] || "").toLowerCase();
      if (arg === "on" || arg === "off") {
        setSound(arg === "on");
        return '<div class="term-line"><span class="term-ok">[ok]</span> interface sound → <span class="term-accent">' + (arg === "on" ? "ON" : "OFF") + '</span></div>';
      }
      const on = setSound(!soundOn);
      return '<div class="term-line"><span class="term-ok">[ok]</span> interface sound → <span class="term-accent">' + (on ? "ON" : "OFF") + '</span></div>';
    },
    coffee: () =>
      '<pre class="term-ascii">' + esc(String.raw`      ( (
       ) )
    ........
    |      |]
    \______/`) + '</pre>'
      + '<div class="term-line"><span class="term-warn">HTTP 418</span> <span class="term-dim">// I\'m a teapot</span></div>'
      + '<div class="term-line term-dim">…but the coffee is brewing. It will be ready in 3–5 minutes.</div>',
    "rm -rf /": () =>
      '<div class="term-line term-err">rm: permission denied — this shell is read-only, and your reflex is exactly why I do this for a living</div>'
      + '<div class="term-line term-dim">nothing else can be deleted. not even the bugs — they are already being patched.</div>',
    "rm": () =>
      '<div class="term-line term-err">rm: permission denied — the portfolio is read-only</div>'
      + '<div class="term-line term-dim">nice try. see also: <span class="term-accent">help</span></div>',
    exit: () =>
      '<div class="term-line term-dim">logout — session kept alive.</div>'
      + '<div class="term-line term-dim">You can check out any time you like, but you can never leave. Try <span class="term-accent">contact</span> instead.</div>',
    hack: () => null,
    clear: () => { if (termOut) termOut.innerHTML = ""; return ""; }
  };

  /* async handlers that work around OUT */
  const ASYNC = {
    sudo: (args) => {
      const cmd = (args[0] || "").toLowerCase();
      if (cmd === "hire-me" || cmd === "hire" || (cmd === "hire" && args[1])) {
        raw(
          '<div class="term-block">'
          + '<div class="term-line"><span class="term-dim">[ sudo ]</span> checking privileges…</div>'
          + '<div class="term-line"><span class="term-ok">[ok]</span> r00tSid is in the sudoers file</div>'
          + '<div class="term-line"><span class="term-ok">[ok]</span> opening channels: full-time &middot; internship &middot; freelance assessment</div>'
          + '<div class="term-line"><span class="term-ok">[ok]</span> establishing secure channel → <a class="term-link" href="#contact">#contact</a></div>'
          + '</div>'
        );
        setTimeout(() => {
          const contact = document.getElementById("contact");
          if (contact) contact.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }, 620);
        toast('<b>Access granted.</b> Channel established — scroll down ↓');
        return;
      }
      if (cmd === "") {
        raw('<div class="term-block"><div class="term-line term-dim">usage: sudo &lt;command&gt; &nbsp;// try <span class="term-accent">sudo hire-me</span></div></div>');
        return;
      }
      raw('<div class="term-block"><div class="term-line term-err">r00tSid is not in the sudoers file. This incident will be reported.</div><div class="term-line term-dim">Nice try — but this portfolio is a demo. Try <span class="term-accent">sudo hire-me</span>.</div></div>');
    },
    hack: (args) => {
      if (hackRunning) { raw('<div class="term-block"><div class="term-line term-dim">hack in progress — one at a time.</div></div>'); return; }
      hackRunning = true;
      const steps = [
        '[*] initializing exploit framework …',
        '[*] scoping authorized targets … 8 organizations · responsible disclosure only',
        '[+] crown jewels located: 8 acknowledgements · $975+ bounties · top 6% TryHackMe',
        '[+] validating every lead against policy (because that\'s the entire job)',
        '[!] no systems were harmed — and no systems were harmed deliberately',
        '[ok] verdict: everything here is already patched'
      ];
      const done = () => {
        hackRunning = false;
        raw('<div class="term-block"><div class="term-line term-ok">[ok] status: <span class="term-strong">clean</span> — try <span class="term-accent">sudo hire-me</span> if you want the real thing</div></div>');
      };
      let i = 0;
      const tick = () => {
        if (i < steps.length) {
          raw('<div class="term-block"><div class="term-line"><span class="term-accent">' + esc(steps[i]) + '</span></div></div>');
          i++;
          setTimeout(tick, 420 + Math.random() * 180);
        } else {
          setTimeout(done, 520);
        }
      };
      tick();
    }
  };

  function uptimeStr() {
    const s = Math.floor((performance.now() - sessionStart) / 1000);
    const hh = String(Math.floor(s / 3600)).padStart(2, "0");
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return hh + ":" + mm + ":" + ss;
  }

  const SHELL_COMMANDS = {
    help: () => OUT.help(),
    whoami: () => OUT.whoami(),
    about: () => OUT.about(),
    skills: () => OUT.skills(),
    arsenal: () => OUT.skills(),
    ops: () => OUT.ops(),
    projects: () => OUT.projects(),
    experience: () => OUT.experience(),
    education: () => OUT.education(),
    certs: () => OUT.certs(),
    contact: () => OUT.contact(),
    socials: () => OUT.socials(),
    resume: () => OUT.resume(),
    banner: () => OUT.banner(),
    neofetch: () => OUT.neofetch(),
    ls: () => OUT.ls(),
    cat: (args) => OUT.cat(args),
    pwd: () => OUT.pwd(),
    cd: () => OUT.cd(),
    date: () => OUT.date(),
    uptime: () => OUT.uptime(),
    history: () => OUT.history(),
    echo: (args) => OUT.echo(args),
    theme: (args) => OUT.theme(args),
    matrix: (args) => OUT.matrix(args),
    sound: (args) => OUT.sound(args),
    nmap: () => OUT.nmap(),
    coffee: () => OUT.coffee(),
    exit: () => OUT.exit(),
    clear: () => OUT.clear(),
    hack: (args) => ASYNC.hack(args),
    "rm -rf /": () => OUT["rm -rf /"](),
    rm: () => OUT.rm(),
    sudo: (args) => ASYNC.sudo(args)
  };
  const CMD_NAMES = Object.keys(SHELL_COMMANDS).filter((k) => !k.includes(" "));

  function runCommand(input) {
    const trimmed = String(input || "").trim();
    if (!trimmed) return;
    addCmd(trimmed);
    const parts = trimmed.split(/\s+/);
    const name = parts[0].toLowerCase();
    const rest = parts.slice(1);

    if (name === "rm" && parts[1] === "-rf" && parts[2] === "/") {
      raw('<div class="term-block">' + OUT["rm -rf /"]() + "</div>");
      return;
    }

    const cmd = SHELL_COMMANDS[name];
    if (!cmd) {
      raw('<div class="term-block"><div class="term-line term-err">zsh: command not found: ' + esc(parts[0]) + '</div><div class="term-line term-dim">type <span class="term-accent">help</span> for what is available</div></div>');
      return;
    }
    const out = cmd(rest);
    if (typeof out === "string" && out) raw('<div class="term-block">' + out + "</div>");
    scrollTerm();
  }

  /* greeting */
  raw(
    '<div class="term-block">'
    + '<div class="term-line term-dim">r00tSid shell v2.0 &middot; read-only demo &middot; everything stays in your browser</div>'
    + '<div class="term-line">try <span class="term-accent">help</span> · <span class="term-accent">whoami</span> · <span class="term-accent">sudo hire-me</span></div>'
    + "</div>"
  );

  /* form submit */
  if (termForm) {
    termForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = termInput ? termInput.value : "";
      if (termInput) { termInput.value = ""; }
      if (!value.trim()) return;
      history.push(value.trim());
      histPos = history.length;
      draft = "";
      hadDraft = false;
      runCommand(value.trim());
    });
  }

  if (termInput) {
    termInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!history.length) return;
        if (histPos === history.length) { hadDraft = true; draft = termInput.value; histPos = history.length; }
        if (histPos > 0) { histPos--; termInput.value = history[histPos] || ""; }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!history.length) return;
        if (histPos < history.length) {
          histPos++;
          termInput.value = histPos === history.length ? (hadDraft ? draft : "") : (history[histPos] || "");
          if (histPos === history.length) hadDraft = false;
        }
      } else if (e.key === "Tab") {
        e.preventDefault();
        const parts = termInput.value.split(/\s+/);
        if (parts.length <= 1) {
          const q = termInput.value.trim().toLowerCase();
          const matches = CMD_NAMES.filter((n) => n.startsWith(q));
          if (matches.length === 1) termInput.value = matches[0] + " ";
          else if (matches.length > 1) {
            addCmd(termInput.value);
            raw('<div class="term-block term-line term-dim">' + matches.map((m) => '<span class="term-accent">' + esc(m) + "</span>").join("&nbsp;&nbsp;") + "</div>");
          }
        }
      } else if (e.key === "l" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (termOut) termOut.innerHTML = "";
      } else if (e.key === "c" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        termInput.value = "";
        raw('<div class="term-block term-line term-dim">^C</div>');
      } else if (e.key === "Enter") {
        /* let form handle */
      }
    });
  }

  /* quick hint chips */
  if (termHints) {
    termHints.addEventListener("click", (e) => {
      const btn = e.target.closest(".hint");
      if (!btn) return;
      const cmd = btn.dataset.cmd;
      if (!cmd) return;
      history.push(cmd);
      histPos = history.length;
      draft = "";
      hadDraft = false;
      runCommand(cmd);
      if (termInput) termInput.focus({ preventScroll: true });
    });
  }

  /* focus terminal on click (except links/inputs/buttons) */
  if (termWindow) {
    termWindow.addEventListener("click", (e) => {
      if (e.target.closest("a, button, input, textarea, select, label")) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && String(sel).length) return;
      if (termInput) termInput.focus({ preventScroll: true });
    });
  }

  /* ── Ops filters ───────────────────────────────────────────────────────── */
  const filterBtns = $$(".filter");
  const opCards = $$("#opsGrid .op-card");
  const opsStatus = $("#opsStatus");
  function applyFilter(filter) {
    filterBtns.forEach((b) => {
      const active = b.dataset.filter === filter;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    let shown = 0;
    opCards.forEach((card) => {
      const tags = (card.dataset.tags || "").split(/\s+/).filter(Boolean);
      const show = filter === "all" || tags.includes(filter);
      card.classList.toggle("is-hidden", !show);
      if (show) {
        shown++;
        card.classList.remove("is-visible");
        void card.offsetWidth;
        card.classList.add("is-visible");
      }
    });
    if (opsStatus) {
      opsStatus.innerHTML = "showing <b>" + String(shown).padStart(2, "0") + "</b> / <span>" + String(opCards.length).padStart(2, "0") + "</span>";
    }
  }
  filterBtns.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn.dataset.filter)));

  /* ── Copy email ────────────────────────────────────────────────────────── */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  const copyBtn = $("#copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const value = copyBtn.dataset.copy || "sidhant0703@gmail.com";
      const ok = await copyText(value);
      if (ok) {
        copyBtn.classList.add("is-copied");
        toast("Email copied → <b>sidhant0703@gmail.com</b>");
        setTimeout(() => copyBtn.classList.remove("is-copied"), 1800);
      } else {
        toast("Copy failed — email is <b>sidhant0703@gmail.com</b>");
      }
    });
  }

  /* ── Contact form ──────────────────────────────────────────────────────── */
  const form = $("#contactForm");
  const formStatus = $("#formStatus");
  const submitBtn = $("#formSubmit");
  const submitText = $("#formSubmitText");
  function setStatus(msg, type) {
    if (!formStatus) return;
    formStatus.className = "form-status is-visible " + (type === "ok" ? "is-ok" : type === "err" ? "is-err" : "");
    formStatus.textContent = msg;
  }
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const gotcha = form.querySelector('[name="_gotcha"]');
      if (gotcha && gotcha.value) {
        setStatus("Transmission received — thanks. I\'ll get back to you soon.", "ok");
        form.reset();
        return;
      }
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (submitBtn) submitBtn.classList.add("is-loading");
      if (submitText) submitText.textContent = "transmitting";
      setStatus("Establishing channel… transmitting message.", "");
      try {
        const res = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" }
        });
        if (res.ok) {
          setStatus("Transmission received. Thanks — I\'ll get back to you within 24–48 hours.", "ok");
          form.reset();
          if (submitText) submitText.textContent = "transmitted_";
          blip(1040, 0.09, "triangle", 0.03);
          toast("Message sent → <b>channel closed cleanly</b>");
          setTimeout(() => { if (submitText) submitText.textContent = "transmit_message"; }, 3200);
        } else {
          let detail = "";
          try {
            const data = await res.json();
            if (data && Array.isArray(data.errors) && data.errors.length) {
              detail = data.errors.map((x) => x.message).join(", ");
            }
          } catch (e2) {}
          throw new Error(detail || "HTTP " + res.status);
        }
      } catch (err) {
        setStatus("Transmission failed" + (err && err.message ? " (" + err.message + ")" : "") + ". Try again, or email me directly at sidhant0703@gmail.com.", "err");
        if (submitText) submitText.textContent = "transmit_message";
      } finally {
        if (submitBtn) submitBtn.classList.remove("is-loading");
      }
    });
  }

  /* ── Konami easter egg ─────────────────────────────────────────────────── */
  let burstEl = null;
  function openBurst() {
    if (!burstEl) {
      burstEl = document.createElement("div");
      burstEl.className = "matrix-burst";
      burstEl.setAttribute("role", "dialog");
      burstEl.setAttribute("aria-modal", "true");
      burstEl.setAttribute("aria-label", "Access granted");
      burstEl.innerHTML =
        '<div class="matrix-burst__inner">'
        + '<pre class="matrix-burst__ascii">' + esc(ACCESS_GRANTED) + "</pre>"
        + '<p class="matrix-burst__text"><b>ACCESS GRANTED.</b> You are now 100% you.</p>'
        + '<button type="button" class="btn btn--solid matrix-burst__btn">continue_</button>'
        + "</div>";
      document.body.appendChild(burstEl);
      burstEl.addEventListener("click", (e) => {
        if (e.target.closest(".matrix-burst__btn") || e.target === burstEl) closeBurst();
      });
      burstEl.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBurst(); });
    }
    burstEl.classList.add("is-on");
    setTimeout(() => {
      const btn = burstEl.querySelector(".matrix-burst__btn");
      if (btn) btn.focus({ preventScroll: true });
    }, 120);
    blip(980, 0.1, "triangle", 0.035);
  }
  function closeBurst() {
    if (burstEl) burstEl.classList.remove("is-on");
  }

  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "KeyB", "KeyA"];
  let konamiPos = 0;
  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (e.key === "Escape") { closeBurst(); return; }
    const expected = KONAMI[konamiPos];
    const isLetter = expected.indexOf("Key") === 0;
    const isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(tag);
    /* letters only count when not typing; arrows count anywhere */
    if (isLetter && isTyping) return;
    const arrowLike = expected.indexOf("Arrow") === 0;
    const actual = arrowLike ? e.key : e.code;
    if (actual === expected || e.key === expected) {
      konamiPos++;
      if (konamiPos === KONAMI.length) { konamiPos = 0; openBurst(); }
    } else {
      konamiPos = e.key === KONAMI[0] ? 1 : 0;
    }
  });

  /* ── GitHub live stats (best effort, silent fail) ─────────────────────── */
  function initGithubStats() {
    const els = $$("[data-repo][data-stat]");
    if (!els.length || !window.fetch) return;
    const repos = [...new Set(els.map((el) => el.dataset.repo))];
    repos.forEach((repo) => {
      fetch("https://api.github.com/repos/" + repo, { headers: { Accept: "application/vnd.github+json" } })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data) return;
          els
            .filter((el) => el.dataset.repo === repo)
            .forEach((el) => {
              const stat = el.dataset.stat;
              if (typeof data[stat] === "number") el.textContent = String(data[stat]);
            });
        })
        .catch(() => {});
    });
  }
  initGithubStats();

  /* ── Welcome telemetry ────────────────────────────────────────────────── */
  toast("<b>r00tSid</b> shell online — type <b>help</b> in the terminal", 3600);
})();
