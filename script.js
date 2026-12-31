// ---------- Coming soon ----------
// (First in this file on purpose.) Sections not public yet are wrapped in
// <template data-soon="Name" data-id="id"> in index.html, so they never load.
// The templates are removed here, before the code below runs, so those
// sections' scripts simply find nothing.
// A link to one doesn't jump anywhere: in the hero the blimp's banner says
// "Tracks / coming soon" for a moment; anywhere else a small note pops up at
// the bottom. The footer lists what's on the way. Launch a section by deleting
// its data-soon attribute; nothing here needs to change.
(() => {
  // <template data-soon="Name" data-id="id"> (nothing inside loads), or an
  // older-style <section id="id" data-soon="Name">
  const soon = [...document.querySelectorAll("template[data-soon], [data-soon][id]")]
    .map((el) => ({ id: el.dataset.id || el.id, name: el.dataset.soon }));
  document.querySelectorAll("template[data-soon], [data-soon]").forEach((el) => el.remove());
  document.querySelectorAll(".content--top").forEach((box) => { if (!box.querySelector("section")) box.remove(); });
  const footer = document.querySelector(".footer");
  const list = document.querySelector(".soon-list");
  const toast = document.querySelector(".soon-toast");
  const blimp = document.querySelector(".hero .blimp");
  const note = blimp && blimp.querySelector(".blimp__note");

  if (list && soon.length) {
    const ul = list.querySelector(".soon-list__items");
    for (const sec of soon) { const li = document.createElement("li"); li.textContent = sec.name; ul.appendChild(li); }
    list.hidden = false;
  }
  // if nothing public comes after About, the footer continues About's water
  if (footer) {
    const main = document.querySelector("main");
    const sections = main ? main.querySelectorAll("section") : [];
    const last = sections[sections.length - 1];
    if (last && last.id === "about") {
      footer.classList.add("footer--after-about");
      last.classList.add("about--last");   // no fade into Tracks: About's blue carries on
    }
  }
  if (!soon.length) return;

  const byId = new Map(soon.map((s) => [s.id, s]));
  let noteTimer = 0, toastTimer = 0;
  function say(name, inHero) {
    if (toast) {   // also read out by screen readers (role="status")
      toast.textContent = `${name} is coming soon`;
      toast.classList.toggle("is-in", !inHero);
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-in"), 2600);
    }
    if (inHero && note) {
      note.innerHTML = "";
      const b = document.createElement("b"); b.textContent = name;
      const s = document.createElement("span"); s.textContent = "coming soon";
      note.append(b, s);
      blimp.classList.remove("is-noting"); void blimp.offsetWidth;   // restart the nod
      blimp.classList.add("is-noting");
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => blimp.classList.remove("is-noting"), 2400);
    }
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const sec = byId.get(a.getAttribute("href").slice(1));
    if (!sec) return;
    e.preventDefault();
    // a building says its own name (Speakers, Judges); other links the section's
    const inHero = !!a.closest(".hero");
    say(inHero ? (a.textContent.trim() || sec.name) : sec.name, inHero);
  });

  // arriving with a link to a hidden section (e.g. /#faq)
  const fromHash = byId.get(location.hash.slice(1));
  if (fromHash) setTimeout(() => say(fromHash.name, false), 600);
})();

// ---------- Blimp countdown ----------
// Its own script block, first in the file, so nothing else on the page can
// stop it: if any other part of the page throws, the countdown still runs.
// Ticks every second (setInterval), recomputing from (target - now) each
// time, so it can't drift; a tick that fails is caught and the next one
// runs anyway. Nothing else writes to the banner text.
(() => {
  // Fri Feb 5, 2027, 5:00 PM New York time (EST = UTC-5). An exact moment,
  // so it's right in every visitor's time zone.
  const TARGET = new Date("2027-02-05T17:00:00-05:00").getTime();
  const AFTER = new Date("2027-02-08T00:00:00-05:00").getTime(); // after Feb 7 (three days: Feb 5-7)
  const cdLong = document.querySelector(".cd-long");   // desktop banner
  const cdShort = document.querySelector(".cd-short"); // phone banner
  const cdLive = document.querySelector(".countdown-live"); // screen readers
  if (!cdLong && !cdShort) return;
  const pad = (n) => String(n).padStart(2, "0");
  // Each number sits in a fixed-width slot (as wide as its digits would be
  // if they were all the widest digit), so the text never jiggles as the
  // seconds change, even in a font without tabular figures.
  const num = (v) => `<span class="cd-num" style="--n:${v.length}">${v}</span>`;
  const blimpEl = document.querySelector(".blimp");
  function measureDigits() {
    try {
      const c = document.createElement("canvas").getContext("2d");
      c.font = '700 100px Gaegu, "Comic Sans MS", cursive';
      let w = 0;
      for (const d of "0123456789") w = Math.max(w, c.measureText(d).width);
      if (w > 0 && blimpEl) blimpEl.style.setProperty("--digit-w", (w / 100).toFixed(3) + "em");
    } catch (e) { /* keep the CSS default */ }
  }
  measureDigits();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureDigits);
  let logged = false;

  function parts(now) {
    const total = Math.max(0, Math.floor((TARGET - now) / 1000)); // whole seconds left
    return {
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60,
    };
  }

  function tick() {
    try {
      const now = Date.now();
      let long, short, spoken;
      if (now >= AFTER) {
        long = short = spoken = "Thanks for coming!";
      } else if (now >= TARGET) {
        long = short = spoken = "Happening now!";
      } else {
        const { days: d, hours: h, minutes: m, seconds: s } = parts(now);
        long = `${num(String(d))} ${d === 1 ? "day" : "days"} ${num(pad(h))} hrs ${num(pad(m))} min ${num(pad(s))} sec`;
        short = `${num(String(d))}d ${num(pad(h))}h ${num(pad(m))}m ${num(pad(s))}s`;
        // screen readers: once a minute, not every second
        spoken = `DevFest starts in ${d} ${d === 1 ? "day" : "days"}, ${h} ${h === 1 ? "hour" : "hours"} and ${m} ${m === 1 ? "minute" : "minutes"}.`;
        if (!logged) {
          logged = true;
          console.log("[countdown] target", new Date(TARGET).toISOString(), "now", new Date(now).toISOString(), { days: d, hours: h, minutes: m, seconds: s });
        }
      }
      // (only numbers and fixed words go in here, so innerHTML is safe)
      if (cdLong && cdLong.innerHTML !== long) cdLong.innerHTML = long;
      if (cdShort && cdShort.innerHTML !== short) cdShort.innerHTML = short;
      if (cdLive && cdLive.textContent !== spoken) cdLive.textContent = spoken;
    } catch (e) {
      console.error("[countdown] tick failed, will retry next second", e);
    }
  }

  tick();                         // right away on load
  setInterval(tick, 1000);
  // background tabs slow timers down: catch up the moment it's visible again
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
})();

// ---------- Sunset image, loaded later ----------
// The pink sunset skyline only fades in as you scroll, so it isn't part of
// the first load: it starts once the page has loaded and the intro has
// finished (so decoding it doesn't stutter the intro), or at the first scroll.
(() => {
  const img = document.querySelector(".skyline--sunset[data-src]");
  if (!img) return;
  const root = document.documentElement;
  let done = false;
  const go = () => {
    if (done) return; done = true;
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    window.removeEventListener("scroll", go);
  };
  const later = () => {
    if (root.classList.contains("intro-on")) { setTimeout(later, 400); return; }
    setTimeout(go, 300);
  };
  window.addEventListener("scroll", go, { passive: true });
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
})();

// ---------- Clickable track windows ----------
(() => {
  const section = document.querySelector("#tracks");
  if (!section) return;

  section.querySelectorAll("[data-track-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const number = button.dataset.trackToggle;
      const swash = section.querySelector(`.track-swash--${number}`);
      if (!swash) return;

      const visible = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(visible));
      button.setAttribute("aria-label", `${visible ? "Hide" : "Show"} Track ${number}`);
      swash.classList.toggle("is-visible", visible);
    });
  });
})();

// Hero water tint (styles.css, "Water tint"): its mask images only load
// over http(s), so it's left off for a page opened straight from disk.
if (location.protocol !== "file:") document.documentElement.classList.add("water-tinted");

// DevFest 2027 - scroll-driven day -> sunset
(() => {
  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const schedule = document.querySelector(".schedule");

  let ticking = false, scrollable = 0, last = "";
  // the Schedule cave is within half a screen of view (IntersectionObserver below)
  let scheduleNear = false, scheduleDirty = true;
  // the hero's scroll length, measured once (and on resize), not every frame
  const measure = () => { scrollable = hero.offsetHeight - window.innerHeight; };
  measure();
  window.addEventListener("resize", () => { measure(); onScroll(); });

  function update() {
    ticking = false;
    // 0 at the top of the page, 1 once the hero has fully scrolled
    const raw = scrollable > 0 ? window.scrollY / scrollable : 1;
    const p = Math.min(1, Math.max(0, raw));
    // ease so the sunset "blooms" instead of fading linearly
    const eased = (p * p * (3 - 2 * p)).toFixed(4);
    // set on the hero (everything that uses it is inside), not the whole
    // page, and only when it changes: past the hero it stays at 1, so the
    // rest of the page scrolls without restyling anything
    if (eased !== last) {
      last = eased;
      hero.style.setProperty("--p", eased);
    }

    // Schedule crystals (only while the cave is near the screen, plus one
    // last update as it leaves, so the rest of the page still scrolls
    // without extra work). The glow builds over most of a screen of scrolling
    // as the cave rises into view, holds while it's on screen, then eases
    // back out as it scrolls away. Reduced motion skips the ramp.
    if (schedule && (scheduleNear || scheduleDirty)) {
      scheduleDirty = false;
      const rect = schedule.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      let glow;
      if (reduceMotion.matches) {
        glow = rect.top < vh * 0.85 && rect.bottom > vh * 0.12 ? 1 : 0;
      } else {
        const rise = (vh - rect.top) / (vh * 0.8);
        const leave = rect.bottom / (vh * 0.6);
        const t = Math.min(1, Math.max(0, Math.min(rise, leave)));
        // Ease out: the light comes up early enough to see, then finishes
        // slowly instead of sitting near-off for most of the scroll.
        glow = 1 - (1 - t) * (1 - t);
      }
      schedule.style.setProperty("--crystal", glow.toFixed(3));

      // The sign stays raised until the cave is well on screen, then the
      // left side drops into place as you arrive. It stays there once
      // settled. Scrolling back above the section lifts it again.
      // Reduced motion leaves it at rest.
      let sign = 1;
      if (!reduceMotion.matches) {
        // It finishes dropping with the cave's top 16% down the screen, or,
        // if the page ends too soon to scroll that far (phones, while the
        // sections after it are "coming soon"), wherever the cave stops.
        const maxScroll = document.documentElement.scrollHeight - vh;
        const endTop = rect.top - (maxScroll - window.scrollY);
        const full = Math.max(vh * 0.16, endTop);
        const drop = (full + vh * 0.34 - rect.top) / (vh * 0.34);
        const u = Math.min(1, Math.max(0, drop));
        sign = 1 - (1 - u) * (1 - u) * (1 - u);
      }
      schedule.style.setProperty("--sign", sign.toFixed(3));
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  if (schedule && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      scheduleNear = entries[0].isIntersecting;
      scheduleDirty = true;            // one more update as it arrives / leaves
      onScroll();
    }, { rootMargin: "50% 0px" }).observe(schedule);
  } else {
    scheduleNear = true;
  }


  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sea = document.querySelector("#sponsors");
  const sponsorsBlock = sea && sea.querySelector(".sponsors");

  // ---------- Sponsors: resting bubbles ----------
  // [x, y, size] in vw (center of the bubble), on the Figma frame: 100vw x
  // 112.7vw with the "Sponsors" heading at 64vw. The section is now taller
  // (bigger logos), so y values below 64 stretch to fill it (see layoutBubbles).
  // Any bubble that would sit on the heading or a logo is pushed sideways.
  const FIGMA_H = 112.7;
  const HEADING_Y = 64;
  const BUBBLES = [
    // original 17, measured from the Figma frame (448px wide -> 100vw)
    [4.9, 4.9, 3.1], [43.8, 18.3, 6.7], [83, 10.7, 6.7], [21.4, 37.5, 11.2],
    [58, 34.8, 6.7], [96, 30.8, 14.7], [71, 53.1, 11.6], [4.5, 59.8, 22.3],
    [24.6, 65.8, 18.8], [91.5, 69.2, 23.2], [13.8, 79.7, 12.5], [74.6, 90.4, 13.8],
    [6.3, 96, 21.4], [32.1, 103.8, 26.8], [95, 102.7, 24.6], [8.9, 110.5, 17.9],
    [74.6, 109.4, 24.6],
    // streams: one bigger bubble with smaller ones trailing above it
    [10, 22, 8.5], [14.5, 17, 4.2], [12, 13, 2.4], [17, 25, 3],
    [64, 9, 9.5], [68.5, 5, 4], [60, 13, 3.2],
    [33, 52, 14], [38.5, 46, 5.5], [29, 45, 3], [36, 58, 2.6],
    [86, 44, 10.5], [81.5, 39, 4.5], [90, 37, 2.8],
    [47, 82, 28], [56, 72, 6],                       // big one behind the logos
    [20, 92, 9], [25, 87, 4.5], [16.5, 86.5, 3],
    [85, 83, 16], [80, 76, 5], [88.5, 74, 2.5],
    [55, 104, 20], [62, 97, 7], [60, 92, 3.2],
    [40, 29, 5], [43, 26, 2.2],
    // singles
    [2.5, 42, 6], [98, 55, 4], [28, 6, 5],
  ];
  const bubbleLayer = sea && sea.querySelector(".bubbles");
  const bubbles = []; // { el, x, y, s, rise, wobble, freq, phase }
  if (bubbleLayer) {
    BUBBLES.forEach(([x, y, s], i) => {
      const b = document.createElement("button");
      b.className = "bubble";
      b.tabIndex = -1;
      // see-through: opacity 0.75-0.85, varied per bubble
      const o = (0.75 + ((i * 37) % 11) / 100).toFixed(2);
      // layering: small bubbles in front of big ones
      const z = s < 6 ? 3 : s < 14 ? 2 : 1;
      // --bd = bob offset, --in = settle delay after the burst (0-0.35s)
      const inDelay = (((i * 53) % 36) / 100).toFixed(2);
      b.style.cssText = `--x:${x};--y:${y};--s:${s};--o:${o};z-index:${z};--d:${5 + (i % 5)}s;--bd:-${(i * 0.7).toFixed(1)}s;--in:${inDelay}s`;
      // pop! then float back a few seconds later
      b.addEventListener("click", () => {
        b.classList.add("popped");
        setTimeout(() => b.classList.remove("popped"), 3500);
      });
      bubbleLayer.appendChild(b);
      bubbles.push({
        el: b, x, y, s,
        // total scroll drift (vw): bigger bubbles feel closer, so they move
        // more. 3..~8vw total, i.e. at most ~4vw either side of the resting spot.
        rise: 3 + (s / 26.8) * 3 + ((i * 7) % 5) * 0.4,
        wobble: 0.4 + ((i * 3) % 5) * 0.12, // sideways sway amplitude (vw)
        freq: 1 + (i % 3) * 0.5,             // sway cycles per pass through the section
        phase: i * 1.7,
      });
    });
  }

  // Place resting bubbles for the current size: stretch the part below the
  // heading to the section's real height, then push any bubble that could
  // touch the heading or a logo (including its bob and scroll drift) sideways
  // out of the way. Uses offsetLeft/Top so the reveal animation's scale
  // doesn't affect it.
  function layoutBubbles() {
    if (!sea || !bubbles.length) return;
    const vw = window.innerWidth / 100;
    const seaHvw = sea.offsetHeight / vw;
    const stretch = (seaHvw - HEADING_Y) / (FIGMA_H - HEADING_Y);
    const keepClear = sponsorsBlock
      ? [...sponsorsBlock.querySelectorAll("h2, .sponsor")].map((el) => ({
          l: sponsorsBlock.offsetLeft + el.offsetLeft,
          t: sponsorsBlock.offsetTop + el.offsetTop,
          w: el.offsetWidth,
          h: el.offsetHeight,
        }))
      : [];
    const margin = 3 * vw; // room for the sideways sway
    for (const b of bubbles) {
      const r = (b.s / 2) * vw;
      const drift = (b.rise / 2 + 1.6) * vw; // scroll drift + bob, up or down
      let y = b.y < HEADING_Y ? b.y : HEADING_Y + (b.y - HEADING_Y) * stretch;
      // keep the whole bubble (with its bob and drift) above the sea's bottom
      // edge, so the FAQ below never slices one in half
      y = Math.min(y, seaHvw - (r + drift) / vw - 1);
      b.el.style.setProperty("--y", y.toFixed(2));
      const cy = y * vw;
      let cx = b.x * vw;
      for (let pass = 0; pass < 4; pass++) {
        let moved = false;
        for (const k of keepClear) {
          const overlapX = cx + r > k.l - margin && cx - r < k.l + k.w + margin;
          const overlapY = cy + r + drift > k.t - margin && cy - r - drift < k.t + k.h + margin;
          if (overlapX && overlapY) {
            cx = cx < k.l + k.w / 2 ? k.l - margin - r : k.l + k.w + margin + r;
            moved = true;
          }
        }
        if (!moved) break;
      }
      b.el.style.setProperty("--nx", (cx - b.x * vw).toFixed(1) + "px");
    }
  }

  // ---------- Sponsors: bubble parallax ----------
  // Only runs while #sponsors is on screen, and never with reduced motion.
  let seaVisible = false;
  let bubbleTicking = false;

  function updateBubbles() {
    bubbleTicking = false;
    checkBurstTrigger();
    if (!seaVisible || reduceMotion.matches) return;
    const rect = sea.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the section's top enters at the bottom of the screen,
    // 1 when its bottom leaves at the top
    const t = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
    const c = t - 0.5; // -0.5 .. 0.5
    for (const b of bubbles) {
      const dy = -c * b.rise; // scroll down -> rise up
      const dx = Math.sin(t * Math.PI * 2 * b.freq + b.phase) * b.wobble;
      b.el.style.setProperty("--px", dx.toFixed(3) + "vw");
      b.el.style.setProperty("--py", dy.toFixed(3) + "vw");
    }
  }

  function requestBubbles() {
    if (seaVisible && !bubbleTicking) {
      bubbleTicking = true;
      requestAnimationFrame(updateBubbles);
    }
  }

  function resetParallax() {
    for (const b of bubbles) {
      b.el.style.removeProperty("--px");
      b.el.style.removeProperty("--py");
    }
  }

  // ---------- Sponsors: "bubble up, then clear" transition ----------
  // .sea[data-phase]: "armed" (waiting) -> "burst" (temporary bubbles rise
  // through the screen) -> "settled" (resting bubbles and sponsors appear).
  // When the section fully leaves the screen it goes back to "armed", so the
  // burst replays next time. With reduced motion there's no data-phase at all.
  // The burst bubbles live in their own layer on the page (not inside the
  // sea, whose overflow: hidden would cut them off at its top edge). It
  // covers the sea plus the whole section above it, sits over everything
  // there (painting, trains, signs), fades out towards its top (mask) and is
  // never clickable. Placed fresh for each burst; bubbles removed as they end.
  let burstLayer = null;
  let burstUp = 0;           // how far the layer reaches above the sea (px)
  function placeBurstLayer() {
    if (!burstLayer) {
      burstLayer = document.createElement("div");
      burstLayer.className = "burst-layer";
      burstLayer.setAttribute("aria-hidden", "true");
      document.body.appendChild(burstLayer);
    }
    const above = sea.previousElementSibling;
    burstUp = above ? above.offsetHeight : window.innerHeight;
    const seaTop = sea.getBoundingClientRect().top + window.scrollY;
    burstLayer.style.top = (seaTop - burstUp).toFixed(0) + "px";
    burstLayer.style.height = (burstUp + sea.offsetHeight).toFixed(0) + "px";
    const fade = `linear-gradient(transparent, #000 ${(burstUp * 0.75).toFixed(0)}px)`;
    burstLayer.style.webkitMaskImage = fade;
    burstLayer.style.maskImage = fade;
  }
  const SETTLE_AT = 950;   // ms after the trigger: burst starts clearing
  const CLEANUP_AT = 2000; // ms: everything temporary is gone by now
  let burstTimers = [];
  let burstAnims = [];

  function setPhase(phase) {
    if (phase) sea.dataset.phase = phase;
    else delete sea.dataset.phase;
  }

  function clearBurst() {
    burstTimers.forEach(clearTimeout);
    burstTimers = [];
    burstAnims.forEach((a) => a.cancel());
    burstAnims = [];
    if (burstLayer) burstLayer.replaceChildren();
  }

  // Trigger once ~30% of the section is on screen (capped at 60% of the
  // window, because on very wide screens 30% of this tall section never fits).
  function checkBurstTrigger() {
    if (!sea || sea.dataset.phase !== "armed" || !seaVisible) return;
    const r = sea.getBoundingClientRect();
    const visible = Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top);
    if (visible >= Math.min(0.3 * r.height, 0.6 * window.innerHeight)) playBurst();
  }

  function playBurst() {
    setPhase("burst");
    placeBurstLayer();
    const rect = sea.getBoundingClientRect();
    const vw = window.innerWidth / 100;
    const W = sea.clientWidth;
    const H = sea.offsetHeight;
    // the part of the section on screen, in section coordinates
    const visTop = Math.max(0, -rect.top);
    const visBot = Math.min(H, window.innerHeight - rect.top);
    const visH = Math.max(visBot - visTop, 200);

    // Sizes 2-25vw, a good mix. Add bubbles until their total area is ~3.2x
    // the visible area (40-60 of them). They overlap and are spread along
    // their paths, so that's what it takes for the screen to look full at the
    // peak. If 60 isn't enough (tall screens), scale them all up (max 2.2x).
    const sizes = [];
    let area = 0;
    const target = 3.2 * W * visH;
    while (sizes.length < 60 && (sizes.length < 40 || area < target)) {
      const s = (2 + 23 * Math.pow(Math.random(), 0.8)) * vw;
      sizes.push(s);
      area += (Math.PI / 4) * s * s;
    }
    const grow = area < target ? Math.min(2.2, Math.sqrt(target / area)) : 1;

    for (const s0 of sizes) {
      const s = s0 * grow;
      const r = s / 2;
      const el = document.createElement("div");
      el.className = "burst-bubble";
      el.style.width = s.toFixed(1) + "px";
      burstLayer.appendChild(el);

      // Start in a band one screen tall below the visible area and rise two
      // screens, so halfway through the band fills the screen, then every
      // bubble ends above the visible area.
      const x0 = (-0.05 + Math.random() * 1.1) * W;
      // (sea coordinates, shifted into the layer, which starts burstUp higher)
      const y0 = burstUp + visBot + r + Math.random() * visH;
      const y1 = y0 - (2 * visH + s + 40);
      const wob = (0.5 + Math.random() * 1.5) * vw;  // sideways wobble
      const freq = 0.6 + Math.random() * 0.8;
      const ph = Math.random() * Math.PI * 2;
      const duration = 1050 + Math.random() * 350;    // 1.05-1.4s
      const delay = Math.pow(Math.random(), 1.3) * 320; // staggered over ~0.3s
      const pops = Math.random() < 0.3;                 // some pop on the way out
      const popAt = 0.6 + Math.random() * 0.2;

      const frames = [];
      const at = (u, scale, opacity) => {
        const ease = 0.75 * u + 0.25 * u * u * (3 - 2 * u);
        const x = x0 + Math.sin(u * Math.PI * 2 * freq + ph) * wob;
        const y = y0 + (y1 - y0) * ease;
        frames.push({
          offset: u,
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${scale})`,
          opacity,
        });
      };
      for (let j = 0; j <= 12; j++) {
        const u = j / 12;
        if (pops && u > popAt) break;
        const fadeIn = Math.min(1, u / 0.08);
        const fadeOut = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
        at(u, (0.85 + 0.15 * Math.min(1, u / 0.15)).toFixed(3), +(0.92 * fadeIn * fadeOut).toFixed(3));
      }
      if (pops) {
        at(popAt, 1, +(0.92 * (popAt > 0.75 ? 1 - (popAt - 0.75) / 0.25 : 1)).toFixed(3));
        at(Math.min(1, popAt + 0.07), 1.4, 0); // same pop as clicking: grow + vanish
        if (popAt + 0.07 < 1) at(1, 1.4, 0);
      }
      const anim = el.animate(frames, { duration, delay, easing: "linear", fill: "both" });
      anim.onfinish = () => el.remove();
      burstAnims.push(anim);
    }

    burstTimers.push(setTimeout(() => setPhase("settled"), SETTLE_AT));
    burstTimers.push(setTimeout(clearBurst, CLEANUP_AT));
  }

  function resetBurst() {
    clearBurst();
    if (sea) setPhase(reduceMotion.matches ? null : "armed");
  }

  if (sea && bubbles.length && "IntersectionObserver" in window) {
    layoutBubbles();
    window.addEventListener("load", layoutBubbles);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutBubbles);
    if ("ResizeObserver" in window && sponsorsBlock) new ResizeObserver(layoutBubbles).observe(sponsorsBlock);

    resetBurst();
    new IntersectionObserver((entries) => {
      seaVisible = entries[0].isIntersecting;
      if (!seaVisible) resetBurst(); // fully left: replay next time
      requestBubbles();
    }).observe(sea);

    const onMotionPref = () => {
      clearBurst();
      if (reduceMotion.matches) { setPhase(null); resetParallax(); }
      else { setPhase(seaVisible ? "settled" : "armed"); requestBubbles(); }
    };
    if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", onMotionPref);
  }

  // ---------- Speakers & Judges: subway trains ----------
  // While the section is on screen, one train at a time rolls through the
  // station car by car (headlights on the way in, red tail lights on the way
  // out); when it's about halfway out, the other one starts arriving on its
  // own track. Hovering a train (or tapping it) pauses both; the car dots
  // jump to a car. Starts over from the left-bound train each time the
  // section comes back. The "now arriving" announcement plays once per page
  // load, as the left-bound train's last car rolls in.
  // Each .train gets data-state: waiting -> arrive -> stopped -> depart.
  // Reduced motion: both parked at the end of the platform, no movement.
  const subway = document.querySelector(".subway");
  const tracks = subway && subway.querySelector(".tracks");
  const trainL = subway && subway.querySelector(".train--left");  // far track
  const trainR = subway && subway.querySelector(".train--right"); // near track
  const soundBtn = subway && subway.querySelector(".sound-toggle");

  // Car-by-car timing (ms)
  const ROLL = 3000;       // one car length, arriving (eases to a stop)
  const ROLL_OUT = 2200;   // one car length, leaving
  const PAUSE = 1100;      // between car lengths, arriving
  const PAUSE_OUT = 700;   // between car lengths, leaving
  const END_PAUSE = 2200;  // at the end of the platform, before leaving
  const JUMP = 900;        // sliding to a car picked with the dots
  const DOT_HOLD = 8000;   // ...then it stays paused this long without interaction

  // ----- Sound (Web Audio, synthesized: no audio files) -----
  // Browsers only allow sound after the visitor has clicked/tapped/pressed a
  // key on the page, so the audio is unlocked on the first such gesture.
  // Scrolling alone doesn't count, so the very first visit may be silent.
  const AC = window.AudioContext || window.webkitAudioContext;
  let actx = null, master = null, duck = null, out = null, speaker = null, voiceIn = null;
  let brownBuf = null, whiteBuf = null;
  const VOLUME = 0.385;    // train sounds + chimes: 70% of the original 0.55
  const ANNOUNCE_VOLUME = 0.7;  // the announcement, 70% of full
  const DUCK = 0.4;        // trains drop to this while the announcement speaks
  let soundOn = true;
  let audioUnlocked = false; // the browser has let the audio run at least once
  let audioHeld = false;     // trains paused: audio frozen too (see holdAudio)
  try { soundOn = localStorage.getItem("devfest-sound") !== "off"; } catch (e) {}

  function unlockAudio() {
    if (!AC || !soundOn) return;
    if (!actx) {
      actx = new AC();
      // Signal chain:
      //   train sounds, chime -> master (VOLUME) -> duck -> bus
      //   announcement        -> station PA band-pass -> voice (ANNOUNCE_VOLUME) -> bus
      //   bus -> out (Sound on/off) -> speakers, plus bus -> reverb -> out
      // duck = trains turned down while the announcement plays. The reverb is
      // a short generated "tiled hall" echo on everything.
      master = actx.createGain();
      master.gain.value = VOLUME;
      duck = actx.createGain();
      const bus = actx.createGain();
      out = actx.createGain();
      out.gain.value = soundOn ? 1 : 0;
      master.connect(duck).connect(bus).connect(out).connect(actx.destination);
      const verb = actx.createConvolver();
      const len = Math.floor(actx.sampleRate * 1.4);
      const ir = actx.createBuffer(2, len, actx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      verb.buffer = ir;
      const wet = actx.createGain();
      wet.gain.value = 0.2;
      bus.connect(verb).connect(wet).connect(out);
      // chime: a band-pass "platform speaker"
      const hp = actx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 420; hp.Q.value = 0.7;
      const lp = actx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 3400; lp.Q.value = 0.9;
      speaker = hp;
      hp.connect(lp).connect(master);
      // announcement recording: station PA band-pass ~300-3500 Hz, a slight
      // mid-range lift, then its own volume, straight onto the bus (not ducked)
      const vhp = actx.createBiquadFilter();
      vhp.type = "highpass"; vhp.frequency.value = 300; vhp.Q.value = 0.8;
      const vlp = actx.createBiquadFilter();
      vlp.type = "lowpass"; vlp.frequency.value = 3500; vlp.Q.value = 0.8;
      const vmid = actx.createBiquadFilter();
      vmid.type = "peaking"; vmid.frequency.value = 1600; vmid.Q.value = 0.9; vmid.gain.value = 4;
      const vgain = actx.createGain();
      vgain.gain.value = ANNOUNCE_VOLUME;
      vhp.connect(vlp).connect(vmid).connect(vgain).connect(bus);
      voiceIn = vhp;
      actx.onstatechange = () => { if (actx.state === "running") audioUnlocked = true; };
      loadAnnouncement();
    }
    if (actx.state === "suspended" && !audioHeld) actx.resume();
  }
  ["pointerdown", "keydown", "touchend"].forEach((t) =>
    window.addEventListener(t, unlockAudio, { passive: true }));

  // ready = allowed by the browser and Sound is on. While the trains are
  // paused the context is suspended, which freezes sounds mid-way; anything
  // scheduled then plays when they resume, in step with the movement.
  const audioReady = () => soundOn && actx && audioUnlocked;

  function holdAudio(hold) {
    audioHeld = hold;
    if (actx && audioUnlocked) { if (hold) actx.suspend(); else if (soundOn) actx.resume(); }
    if (window.speechSynthesis) { if (hold) speechSynthesis.pause(); else speechSynthesis.resume(); }
  }

  function noise(brown) {
    if (brown && brownBuf) return brownBuf;
    if (!brown && whiteBuf) return whiteBuf;
    const len = actx.sampleRate * 2;
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else d[i] = w;
    }
    return brown ? (brownBuf = buf) : (whiteBuf = buf);
  }

  function panner(t0, from, to, dur) {
    if (!actx.createStereoPanner) return master;
    const p = actx.createStereoPanner();
    p.pan.setValueAtTime(from, t0);
    p.pan.linearRampToValueAtTime(to, t0 + dur);
    p.connect(master);
    return p;
  }

  // one "clack" of the wheels over a rail joint
  function clack(t, out, vol) {
    const src = actx.createBufferSource();
    src.buffer = noise(false);
    const bp = actx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 1.4;
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(bp).connect(g).connect(out);
    src.start(t, Math.random() * 1.5, 0.1);
  }

  // Train sound only at two moments (the car-by-car slides in between are
  // silent): "arrive" = rumble + wheel clacks as it first pulls in, slowing
  // and fading out by its first stop; "leave" = rumble + clacks as it pulls
  // out, speeding up and fading as it goes off-screen. Panned from where the
  // train is to where it's going. No squeal or whistle tones anywhere.
  function trainSound({ kind, dur, panFrom, panTo, vol }) {
    if (!audioReady()) return;
    const arriving = kind === "arrive";
    const t0 = actx.currentTime + 0.03;
    const end = t0 + dur;
    const out = panner(t0, panFrom, panTo, dur);

    // rumble
    const src = actx.createBufferSource();
    src.buffer = noise(true);
    src.loop = true;
    const lp = actx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(arriving ? 420 : 160, t0);
    lp.frequency.exponentialRampToValueAtTime(arriving ? 120 : 460, end);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    if (arriving) {           // already rolling when it appears, dies away as it stops
      g.gain.linearRampToValueAtTime(vol, t0 + 0.35);
      g.gain.linearRampToValueAtTime(vol * 0.45, t0 + dur * 0.6);
      g.gain.linearRampToValueAtTime(0.0001, end);
    } else {                  // starts up, then fades into the tunnel
      g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, end);
    }
    src.connect(lp).connect(g).connect(out);
    src.start(t0);
    src.stop(end + 0.1);

    // wheels: pairs of clacks, spreading out as it slows (or bunching up as it speeds away)
    let t = t0 + 0.08;
    while (t < end - 0.25) {
      const u = (t - t0) / dur;                      // 0..1
      const gap = arriving ? 0.2 + 0.55 * u * u : 0.75 - 0.5 * u;
      const fade = arriving ? 1 - u : Math.min(1, u * 4) * (1 - u);
      const v = (0.05 * vol / 0.35) * fade + 0.0002;
      clack(t, out, v);
      clack(t + 0.085, out, v * 0.8);
      t += gap;
    }
  }

  // "chhhh": the air brakes letting go once a train has stopped. A short
  // burst of soft filtered noise (~0.8 s) that fades out, panned to the train.
  function hiss(pan, vol) {
    if (!audioReady()) return;
    const t0 = actx.currentTime + 0.03;
    const out = panner(t0, pan, pan, 0.9);
    const src = actx.createBufferSource();
    src.buffer = noise(false);
    const hp = actx.createBiquadFilter();
    hp.type = "highpass"; hp.frequency.value = 1800;
    const lp = actx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 6500;
    lp.frequency.setValueAtTime(6500, t0);
    lp.frequency.exponentialRampToValueAtTime(3200, t0 + 0.8);
    const g = actx.createGain();
    const peak = 0.11 * vol / 0.35;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.04);
    g.gain.setValueAtTime(peak, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8);
    src.connect(hp).connect(lp).connect(g).connect(out);
    src.start(t0, Math.random(), 0.85);
  }

  // "Uptown 1 train... now arriving." - a two-tone chime, then the
  // browser's built-in speech in two parts with a short pause, the trains
  // turned down underneath so it's clearly heard. (The speech itself can't be
  // run through the band-pass/reverb: browsers don't expose its audio.)
  let voice = null;
  // the most natural-sounding English voice available
  function pickVoice() {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    if (!vs.length) return;
    const en = vs.filter((v) => /^en([-_]|$)/i.test(v.lang));
    const score = (v) =>
      (/natural|neural/i.test(v.name) ? 100 : 0) +
      (/online/i.test(v.name) ? 40 : 0) +
      (/aria|jenny|google us english|samantha|ava|allison/i.test(v.name) ? 25 : 0) +
      (/US/i.test(v.lang) ? 10 : 0) +
      (v.default ? 2 : 0);
    voice = en.sort((x, y) => score(y) - score(x))[0] || vs.find((v) => v.default) || null;
  }
  if (window.speechSynthesis) {
    pickVoice();
    // voices usually load a moment after the page; pick again when they do
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", pickVoice);
    else speechSynthesis.onvoiceschanged = pickVoice;
  }
  function setDuck(on, at) {
    if (duck) duck.gain.setTargetAtTime(on ? DUCK : 1, at || actx.currentTime, on ? 0.15 : 0.4);
  }
  // a wait that stands still while the trains (and sound) are paused
  function audioWait(ms, cb) {
    let left = ms, last = performance.now();
    const step = () => {
      const now = performance.now();
      if (!audioHeld) left -= now - last;
      last = now;
      if (left <= 0) cb(); else setTimeout(step, 50);
    };
    setTimeout(step, 50);
  }
  // A real recording, if there is one: assets/announcement.mp3. Fetched and
  // decoded once (when the audio unlocks) so it plays through Web Audio, with
  // the same volume control, the station PA band-pass and the reverb. Missing
  // or broken file (or opened from file://, where fetch isn't allowed): the
  // speech fallback above is used instead.
  let annBuf = null;
  let annLoading = null;
  function loadAnnouncement() {
    // (pages opened straight from disk, file://, aren't allowed to fetch)
    if (annLoading || !actx || !window.fetch || location.protocol === "file:") return;
    annLoading = fetch("assets/announcement.mp3")
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((data) => new Promise((res, rej) => actx.decodeAudioData(data, res, rej)))
      .then((buf) => { annBuf = buf; })
      .catch(() => { annBuf = null; });   // fine: speech synthesis it is
  }

  // Two-tone chime, then "Uptown 1 train... now arriving.": the recording
  // if it loaded, otherwise the browser's speech in two parts with a short
  // pause. Trains are turned down underneath so it's clearly heard.
  // Returns false if it couldn't play (sound not allowed yet / off).
  function announce() {
    if (!audioReady() || reduceMotion.matches) return false;
    chime(0.06);
    if (annBuf) {
      const src = actx.createBufferSource();
      src.buffer = annBuf;
      src.connect(voiceIn);
      const at = actx.currentTime + 0.9;     // after the chime's first note
      src.start(at);
      setDuck(true, at - 0.1);
      src.onended = () => setDuck(false);
      return true;
    }
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return true;
    if (!voice) pickVoice();
    const say = (text) => {
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : "en-US";
      u.rate = 0.9;
      u.pitch = 1;
      u.volume = ANNOUNCE_VOLUME;
      return u;
    };
    const first = say("Uptown 1 train...");
    const second = say("...now arriving.");
    const done = () => setDuck(false);
    first.onend = () => audioWait(400, () => { if (soundOn) synth.speak(second); else done(); });
    first.onerror = done;
    second.onend = done;
    second.onerror = done;
    synth.cancel();
    audioWait(900, () => {             // after the chime's first note
      if (!soundOn) return;
      setDuck(true);
      synth.speak(first);
    });
    return true;
  }

  // two-note "ding-dong" (doors / announcement)
  function chime(level = 0.07) {
    if (!audioReady()) return;
    const t0 = actx.currentTime + 0.05;
    [[659.25, 0], [523.25, 0.42]].forEach(([f, dt]) => {
      const o = actx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(level, t0 + dt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 1.2);
      o.connect(g).connect(speaker || master);
      o.start(t0 + dt);
      o.stop(t0 + dt + 1.25);
    });
  }

  function setSound(on, fromClick) {
    soundOn = on;
    if (fromClick) { try { localStorage.setItem("devfest-sound", on ? "on" : "off"); } catch (e) {} }
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.querySelector(".sound-toggle__label").textContent = on ? "Sound on" : "Sound off";
    if (on && fromClick) unlockAudio();
    // mute right away (including a train that's already rumbling)
    if (out) out.gain.setTargetAtTime(on ? 1 : 0, actx.currentTime, 0.05);
    if (!on && window.speechSynthesis) { speechSynthesis.cancel(); setDuck(false); }
  }
  if (soundBtn) {
    if (!AC) soundBtn.hidden = true;
    setSound(soundOn);
    soundBtn.addEventListener("click", () => setSound(!soundOn, true));
  }

  // ----- Trains: one at a time, car by car -----
  // Positions are px along the track (translate). A train rolls forward one
  // car length, pauses, rolls another... until its front reaches the end of
  // the platform; it waits there, then rolls on out the same way. Once it's
  // about halfway off the screen, the other train starts rolling in on its
  // own track.
  //
  // Measured from the art (fractions of the train's length), cars numbered
  // left to right as they appear on screen:
  const CAR = 0.2455;              // car pitch: front of one car to the next
  const BUSY = [0.0647, 0.1919];   // left-bound car 1: windows + info panel
  const FRONT_WINDOW = { "-1": 0.149, "1": 0.8507 };   // front car's window center
  const CAR_CENTER = { "-1": [0.119, 0.3645, 0.61, 0.8555], "1": [0.146, 0.3915, 0.637, 0.8825] };
  const WIN_CENTER = { "-1": [0.149, 0.3935, 0.6407, 0.8848], "1": [0.1148, 0.3593, 0.6062, 0.8507] };

  function makeTrain(el, dir /* -1 = heads left, 1 = heads right */) {
    const row = el.parentElement;
    const t = { el, dir, row, anim: null, jumpAnim: null, idle: Promise.resolve() };

    t.setState = (s) => { el.dataset.state = s; };
    t.place = (x) => { t.x = x; el.style.translate = `${x.toFixed(1)}px 0`; };
    // where it is on screen right now, even mid-slide
    t.currentX = () => {
      if (!t.anim && !t.jumpAnim) return t.x;
      const v = parseFloat(getComputedStyle(el).translate);
      return Number.isFinite(v) ? v : t.x;
    };
    t.stop = () => {
      if (t.anim) { t.anim.cancel(); t.anim = null; }
      if (t.jumpAnim) { t.jumpAnim.cancel(); t.jumpAnim = null; }
      delete el.dataset.moving;
    };

    // Where it pauses, for the current screen size.
    t.plan = () => {
      const W = row.clientWidth;
      const L = el.offsetWidth;
      const C = CAR * L;
      // End of the platform: the front car right at the far edge. If one car
      // is wider than the screen (phones), center the front car's window.
      const end = C <= W
        ? (dir < 0 ? 0 : W - L)
        : W / 2 - FRONT_WINDOW[dir] * L;
      const shown = (x) => Math.min(W, x + L) - Math.max(0, x);
      // arriving: from fully off-screen (behind it) to the end, a car at a time
      const k = Math.ceil((dir < 0 ? W - end : end + L) / C);
      const arrive = [];
      for (let i = k; i >= 0; i--) arrive.push(end - dir * i * C);
      // leaving: on a car at a time until fully off-screen ahead of it
      const exit = dir < 0 ? -L : W;
      const leave = [];
      for (let i = 1; ; i++) {
        const x = end + dir * i * C;
        if (dir < 0 ? x <= exit : x >= exit) break;
        leave.push(x);
      }
      leave.push(exit);
      // skip pauses where barely any of the train is on screen
      const worth = (x) => shown(x) >= 0.3 * Math.min(C, W);
      return {
        W, L, C, end,
        arrive: arrive.filter((x, i) => i === 0 || i === arrive.length - 1 || worth(x)),
        leave: leave.filter((x, i) => i === leave.length - 1 || worth(x)),
      };
    };

    // Roll to x. Resolves "done" when it gets there, or "cancel" if it was
    // interrupted (a car-dot jump, or the sequence stopping).
    t.roll = (x, ms, easing, paused) => new Promise((res) => {
      const from = t.currentX();
      t.stop();
      t.place(x);
      el.dataset.moving = "";
      const a = el.animate([{ translate: `${from}px 0` }, { translate: `${x}px 0` }], { duration: ms, easing });
      t.anim = a;
      if (paused) a.pause();
      a.onfinish = () => { if (t.anim === a) { t.anim = null; delete el.dataset.moving; } res("done"); };
      a.oncancel = () => res("cancel");
    });

    // Glide straight to x (car dots). Not affected by the pause.
    t.jumpTo = (x, ms) => {
      const from = t.currentX();
      t.stop();
      t.place(x);
      if (ms > 0) {
        t.jumpAnim = el.animate([{ translate: `${from}px 0` }, { translate: `${x}px 0` }],
          { duration: ms, easing: "cubic-bezier(.45, 0, .25, 1)" });
        t.jumpAnim.onfinish = () => { t.jumpAnim = null; };
      }
    };
    return t;
  }

  if (subway && tracks && trainL && trainR && "IntersectionObserver" in window) {
    const far = makeTrain(trainL, -1);   // speakers, far track
    const near = makeTrain(trainR, 1);   // judges, near track
    far.vol = 0.26;
    near.vol = 0.35;
    const order = [far, near];
    const dotsBox = subway.querySelector(".car-dots");
    const dots = dotsBox ? [...dotsBox.querySelectorAll(".car-dot")] : [];
    const playBtn = dotsBox && dotsBox.querySelector(".car-play");
    let runId = 0;
    let running = false;
    let onScreen = false;
    let active = far;          // the train in the station (the dots follow it)
    let announced = false;     // "now arriving": once per page load (a refresh resets it)
    const STOP = new Error("stopped");
    const check = (id) => { if (id !== runId) throw STOP; };

    // ----- Pausing -----
    // Reasons it's paused: "hover" (mouse over a train), "tap" (a train was
    // tapped on a touch screen), "dot" (a car was picked with the dots),
    // "button" (the pause button). Paused = movement, waits and sound all
    // frozen exactly where they are.
    const reasons = new Set();
    const isPaused = () => reasons.size > 0;
    const held = () => reasons.has("tap") || reasons.has("dot") || reasons.has("button");
    function setPause(reason, on) {
      const was = isPaused();
      if (on) reasons.add(reason); else reasons.delete(reason);
      const now = isPaused();
      if (was !== now) {
        for (const t of order) if (t.anim) { if (now) t.anim.pause(); else t.anim.play(); }
        holdAudio(now);
      }
      subway.toggleAttribute("data-paused", now);
      subway.toggleAttribute("data-held", held());
      if (playBtn) playBtn.setAttribute("aria-label", held() ? "Play the trains" : "Pause the trains");
    }
    function clearPauses() {
      for (const r of [...reasons]) setPause(r, false);
      endDotHold(true);
    }

    // a wait that stands still while paused
    const sleep = (ms, id) => new Promise((res) => {
      let left = ms;
      let last = performance.now();
      const tick = (now) => {
        if (id !== runId) return;
        if (!isPaused()) left -= now - last;
        last = now;
        if (left <= 0) res(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const whenRunning = (id) => sleep(1, id);

    // stereo position of whatever part of the train is on screen
    const panAt = (x, p) => {
      const a = Math.max(0, x), b = Math.min(p.W, x + p.L);
      const c = b > a ? (a + b) / 2 : x < 0 ? 0 : p.W;
      return Math.max(-1, Math.min(1, (c / p.W) * 2 - 1)) * 0.75;
    };

    // Put the pillar where it never hides a name on the left-bound train:
    // clear of the name windows + info panels both where the train pauses
    // (whole car lengths apart, so every pause lines up the same way) and
    // when the car dots center a car's window. As close to the middle as
    // that allows.
    function placePillar() {
      const p = far.plan();
      const pillarEl = subway.querySelector(".pillar");
      const half = (pillarEl ? pillarEl.getBoundingClientRect().width : 40) / 2;
      const spans = [];   // busy [from, to] in screen px, repeating every car
      const add = (x0) => { for (let m = -8; m <= 8; m++) spans.push([x0 + BUSY[0] * p.L + m * p.C, x0 + BUSY[1] * p.L + m * p.C]); };
      add(p.end);                                   // the pauses
      add(p.W / 2 - WIN_CENTER["-1"][0] * p.L);     // a car centered by the dots
      let best = null, bestCost = Infinity;
      for (let x = half + 4; x <= p.W - half - 4; x += 2) {
        let cost = 0;
        for (const [a, b] of spans) cost += Math.max(0, Math.min(b, x + half + 6) - Math.max(a, x - half - 6));
        cost = cost * 1000 + Math.abs(x - p.W / 2);  // clear first, then central
        if (cost < bestCost) { bestCost = cost; best = x; }
      }
      subway.style.setProperty("--pillar-x", best === null ? "50%" : best.toFixed(0) + "px");
    }

    // Roll through a list of stops, a car length at a time. After a car-dot
    // jump it carries on from wherever the train now is. o.before(i, x, p) /
    // o.after(i, x, p) run around the roll to stop i (sounds, announcement).
    async function travel(t, points, o, id) {
      const ahead = (x) => (t.dir < 0 ? x < t.x - 1 : x > t.x + 1);
      let i = 0;
      while (i < points.length) {
        while (i < points.length && !ahead(points[i])) i++;
        if (i >= points.length) break;
        const x = points[i];
        const last = i === points.length - 1;
        const p = t.plan();
        if (o.before) o.before(i, x, p);
        const r = await t.roll(x, o.ms, o.easing(i, last), isPaused());
        check(id);
        if (r === "cancel") { await whenRunning(id); check(id); continue; }
        if (o.after) o.after(i, x, p);
        i++;
        if (!last) { await sleep(o.pause, id); check(id); }
      }
    }

    // Start the next train once this one is about halfway off the screen
    // (half of what was showing when it started leaving has gone).
    function whenHalfGone(t, id, cb) {
      const shown = () => {
        const r = t.el.getBoundingClientRect();
        const rr = t.row.getBoundingClientRect();
        return Math.max(0, Math.min(r.right, rr.right) - Math.max(r.left, rr.left));
      };
      const start = shown();
      const tick = () => {
        if (id !== runId) return;
        if (t.el.dataset.state !== "depart" || shown() <= start * 0.5) cb();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    // One train's trip through the station. Sound only at:
    //   the first roll in from off-screen (rumble + clacks, fading out as it
    //     reaches its first stop) and the air-brake hiss at that stop;
    //   the roll that brings the last car (car 4) into the station: the hiss
    //     again at that stop, and on the left-bound train the "now arriving"
    //     announcement (once per page load);
    //   the final roll off-screen (rumble + clacks, fading as it goes).
    // Every other car-by-car slide is silent.
    async function pass(t, id) {
      await t.idle;                    // still finishing its last trip? wait
      check(id);
      const p = t.plan();
      t.place(p.arrive[0]);
      t.setState("arrive");            // headlights on
      setActive(t);
      await travel(t, p.arrive.slice(1), {
        ms: ROLL, pause: PAUSE,
        // the first roll comes in at speed and brakes; the rest ease in/out
        easing: (i) => (i === 0 ? "cubic-bezier(.15, .55, .3, 1)" : "cubic-bezier(.4, 0, .2, 1)"),
        before: (i, x, q) => { if (i === 0) trainSound({ kind: "arrive", dur: ROLL / 1000, panFrom: panAt(t.x, q), panTo: panAt(x, q), vol: t.vol }); },
        after: (i, x, q) => { if (i === 0) hiss(panAt(x, q), t.vol); },
      }, id);
      t.setState("stopped");           // at the end of the platform
      chime();
      await sleep(END_PAUSE, id);
      check(id);
      t.setState("depart");            // tail lights on
      whenHalfGone(t, id, () => go(t === far ? near : far, id));
      const lastCar = p.leave.length - 2;   // the stop that brings car 4 in (-1: none)
      await travel(t, p.leave, {
        ms: ROLL_OUT, pause: PAUSE_OUT,
        easing: (i, last) => (last ? "cubic-bezier(.5, 0, .9, .6)" : "cubic-bezier(.45, 0, .25, 1)"),
        before: (i, x, q) => {
          if (i === lastCar && t === far && !announced) announced = announce();
          if (i === p.leave.length - 1) trainSound({ kind: "leave", dur: ROLL_OUT / 1000, panFrom: panAt(t.x, q), panTo: panAt(x, q), vol: t.vol });
        },
        after: (i, x, q) => { if (i === lastCar) hiss(panAt(x, q), t.vol); },
      }, id);
      t.setState("waiting");
    }

    function go(t, id) {
      t.idle = pass(t, id).catch(() => {});
    }

    // ----- Car dots -----
    // The row follows the train in the station; the car nearest the middle
    // of the screen gets the lit dot (checked every frame while on screen).
    function setActive(t) {
      active = t;
      if (!dotsBox) return;
      dotsBox.dataset.track = t === far ? "far" : "near";
      const names = [...t.el.querySelectorAll(".rider__name")].map((n) => n.textContent.trim());
      dots.forEach((d, k) => d.setAttribute("aria-label", `Go to car ${k + 1}` + (names[k] ? `: ${names[k]}` : "")));
    }
    let lit = -1;
    function highlight() {
      if (!onScreen || !dotsBox) return;
      const r = active.el.getBoundingClientRect();
      const rr = active.row.getBoundingClientRect();
      const mid = rr.left + rr.width / 2;
      let best = -1, bestD = Infinity;
      if (active.el.dataset.state !== "waiting" && r.right > rr.left && r.left < rr.right) {
        CAR_CENTER[active.dir].forEach((f, k) => {
          const d = Math.abs(r.left + f * r.width - mid);
          if (d < bestD) { bestD = d; best = k; }
        });
      }
      if (best !== lit) {
        lit = best;
        dots.forEach((d, k) => { if (k === best) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
      }
      requestAnimationFrame(highlight);
    }

    // Picking a car: pause both trains and glide that car (its name window)
    // to the middle. It
    // stays paused until the same dot / the play button is clicked, or 8 s
    // pass with no interaction in the section.
    let picked = null;
    let dotTimer = 0;
    function armDotTimer() {
      clearTimeout(dotTimer);
      dotTimer = setTimeout(() => endDotHold(), DOT_HOLD);
    }
    function endDotHold(quiet) {
      clearTimeout(dotTimer);
      picked = null;
      if (!quiet) setPause("dot", false);
    }
    function pickCar(k) {
      const t = active;
      const p = t.plan();
      const frac = WIN_CENTER[t.dir][k];   // its name window in the middle
      const x = p.W / 2 - frac * p.L;
      if (reduceMotion.matches) { t.jumpTo(x, 0); return; }   // just show it
      if (reasons.has("dot") && picked === k) { endDotHold(); return; }
      picked = k;
      setPause("dot", true);
      armDotTimer();
      if (t.el.dataset.state === "waiting") t.setState("arrive");
      t.jumpTo(x, JUMP);
    }
    dots.forEach((d, k) => d.addEventListener("click", () => pickCar(k)));
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (held()) { setPause("tap", false); setPause("button", false); endDotHold(); }
        else setPause("button", true);
      });
    }
    ["pointerdown", "pointermove", "keydown", "wheel"].forEach((type) =>
      subway.addEventListener(type, () => { if (reasons.has("dot")) armDotTimer(); }, { passive: true }));

    // ----- Hover / tap to pause -----
    for (const t of order) {
      t.el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") setPause("hover", true); });
      t.el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") setPause("hover", false); });
      t.el.addEventListener("pointerup", (e) => {
        if (e.pointerType !== "mouse") setPause("tap", !reasons.has("tap"));
      });
    }

    // ----- Start / stop -----
    function stopAll() {
      runId++;
      running = false;
      clearPauses();
      if (window.speechSynthesis) speechSynthesis.cancel();
      setDuck(false);
      for (const t of order) {
        t.stop();
        t.idle = Promise.resolve();
        const p = t.plan();
        if (reduceMotion.matches) {    // parked at the end of the platform
          t.place(p.end);
          t.setState("stopped");
        } else {
          t.place(p.arrive[0]);
          t.setState("waiting");
        }
      }
      setActive(far);
      if (playBtn) playBtn.hidden = reduceMotion.matches;
      placePillar();
    }

    function start() {
      if (running || reduceMotion.matches) return;
      stopAll();
      running = true;
      go(far, runId);                  // the left-bound train goes first
    }

    if (dotsBox) dotsBox.hidden = false;
    stopAll();
    // Runs while the section is on screen; starts over each time it comes back.
    new IntersectionObserver((entries) => {
      const e = entries[0];
      const was = onScreen;
      onScreen = e.isIntersecting;
      if (onScreen && !was) requestAnimationFrame(highlight);
      if (!e.isIntersecting) stopAll();
      else if (e.intersectionRatio >= 0.35 || e.intersectionRect.height >= 0.6 * window.innerHeight) start();
    }, { threshold: [0, 0.1, 0.2, 0.35, 0.5] }).observe(subway);

    let resizeTimer = 0;
    let lastW = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === lastW) return;   // phone toolbars showing/hiding
      lastW = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const was = running;
        stopAll();
        if (was && onScreen) start();
      }, 250);
    });
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", () => { stopAll(); if (onScreen) start(); });
    }
  }

  // ----- Sponsors: big bubbles rising up out of the sea -----
  // Drawn twice, identically (same position, size and timing, created in
  // the same frame so they stay in step): in the sea and in the subway
  // section above, so each one looks like a single bubble crossing the edge
  // (styles.css .rising). Pseudo-random but the same on every visit.
  const risers = document.querySelectorAll(".rising");
  if (risers.length) {
    const R = (i, n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 7; i++) {
      const t = 17 + R(i, 1) * 10;                 // 17-27 s for the whole rise
      // spread across the width in 7 lanes, a little jitter in each
      const style = `--x:${(2 + (i * 13.4) + R(i, 2) * 6).toFixed(1)};--s:${(10 + R(i, 3) * 7).toFixed(1)};` +
        `--t:${t.toFixed(1)}s;--d:-${(R(i, 4) * t).toFixed(1)}s;--w:${(3 + R(i, 5) * 2.5).toFixed(1)}s`;
      risers.forEach((layer) => {
        const b = document.createElement("div");
        b.className = "rise-bubble";
        b.style.cssText = style;
        layer.appendChild(b);
      });
    }
  }

  window.addEventListener("scroll", () => { onScroll(); requestBubbles(); }, { passive: true });
  window.addEventListener("resize", () => { onScroll(); layoutBubbles(); requestBubbles(); });
  update();
})();

// ---------- FAQ: the reef ----------
// One answer open at a time. The bear swims along the dashed line: to the
// height of your mouse anywhere in the FAQ (else the question you tabbed to,
// else the open one, else the first), and its lantern lights the number it's
// next to. The line is redrawn through the number circles whenever the list
// changes size (an answer opening or closing, a resize, the font loading).
(() => {
  const faq = document.querySelector(".faq");
  if (!faq) return;

  // drifting specks in the twilight water (same every visit: seeded, not random)
  const motes = document.querySelector(".reef__motes");
  if (motes) {
    const R = (i, n) => ((Math.sin(i * 91.17 + n * 47.3) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 18; i++) {
      const t = 16 + R(i, 1) * 14;              // 16-30 s to drift up
      const m = document.createElement("span");
      m.className = "mote";
      m.style.cssText = `--x:${(3 + R(i, 2) * 94).toFixed(1)};--s:${(2 + R(i, 3) * 3.5).toFixed(1)}px;` +
        `--t:${t.toFixed(1)}s;--d:-${(R(i, 4) * t).toFixed(1)}s;--o:${(0.35 + R(i, 5) * 0.5).toFixed(2)}`;
      motes.appendChild(m);
    }
  }
  const list = faq.querySelector(".faq__list");
  const items = [...faq.querySelectorAll(".faq__item")];
  const buttons = items.map((li) => li.querySelector(".faq__q"));
  const path = faq.querySelector(".faq__line");
  const revealPath = faq.querySelector(".faq__path-reveal");
  let pathParts = null;          // the line, and its length up to each number
  const bear = faq.querySelector(".faq__bear");
  const bearImg = bear && bear.querySelector("img");
  let openIdx = -1;
  let focusIdx = -1;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let geo = null;                // number centers + the line's length up to each
  let pointerY = null;           // mouse height in .faq px, while it's over the FAQ
  let followTip = false;         // while the line draws, the bear rides its tip

  // A little group of bubbles that drift up and fade (the bear's trail).
  // x, y = where they start, in the container's px. Opacity + transform only;
  // each removes itself when done.
  function puff(container, x, y, n, spread, scale = 1) {
    for (let i = 0; i < n; i++) {
      // a mix of sizes: mostly small, some medium, now and then a big one
      const r = Math.random();
      const s = scale * (r < 0.55 ? 6 + Math.random() * 6 : r < 0.88 ? 12 + Math.random() * 10 : 22 + Math.random() * 14);
      const b = document.createElement("span");
      b.className = "puff";
      b.style.width = `${s.toFixed(1)}px`;
      const x0 = x + (Math.random() - 0.5) * spread - s / 2;
      const y0 = y + (Math.random() - 0.5) * spread * 0.6 - s / 2;
      const rise = 60 + s * 3 + Math.random() * 60, drift = (Math.random() - 0.5) * (20 + s);   // big ones float further
      container.appendChild(b);
      b.animate([
        { transform: `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${(x0 + drift * 0.3).toFixed(1)}px, ${(y0 - rise * 0.25).toFixed(1)}px) scale(1)`, opacity: .9, offset: 0.2 },
        { transform: `translate(${(x0 + drift).toFixed(1)}px, ${(y0 - rise).toFixed(1)}px) scale(1.05)`, opacity: 0 }
      ], { duration: 1000 + s * 30 + Math.random() * 700, easing: "ease-out", fill: "forwards" }).onfinish = () => b.remove();
    }
  }
  // ----- The sign: little bubbles rise from the bubbles drawn by its "Q"
  // every few seconds, and it swings on its ropes (letting out a puff) when
  // you point at it or tap it. None of it with reduced motion. -----
  const reefSec = document.querySelector(".reef");
  const sign = document.querySelector(".reef__sign");
  const signImg = sign && sign.querySelector("img");
  if (reefSec && signImg && !calm) {
    const signBubbles = document.createElement("div");
    signBubbles.className = "reef__sign-bubbles";
    signBubbles.setAttribute("aria-hidden", "true");
    reefSec.insertBefore(signBubbles, sign);
    const fromSign = (n, spread, scale) => {      // the drawn bubbles: 82% across, 60% down the art
      const R = reefSec.getBoundingClientRect(), S = signImg.getBoundingClientRect();
      puff(signBubbles, S.left - R.left + S.width * 0.82, S.top - R.top + S.height * 0.6, n, spread, scale);
    };
    let signOnScreen = false;
    new IntersectionObserver((e) => { signOnScreen = e[0].isIntersecting; }).observe(sign);
    (function drip() {
      if (signOnScreen && !document.hidden) fromSign(1 + (Math.random() < 0.35 ? 1 : 0), 10, 0.55);
      setTimeout(drip, 1800 + Math.random() * 2400);
    })();
    let swinging = null;
    const swing = () => {
      if (swinging && swinging.playState === "running") return;
      swinging = signImg.animate([
        { rotate: "0deg" }, { rotate: "6deg" }, { rotate: "-4.5deg" }, { rotate: "3deg" },
        { rotate: "-1.8deg" }, { rotate: "0.8deg" }, { rotate: "0deg" }
      ], { duration: 1900, easing: "ease-in-out" });   // a damped swing, settling back
      fromSign(4, 26, 0.75);
    };
    sign.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") swing(); });
    sign.addEventListener("click", swing);

    // the first time the FAQ comes into view, the sign is let down on its
    // ropes from the surface and bounces to a stop
    const dropIn = () => signImg.animate([
      { translate: "0 -125%" }, { translate: "0 5%", offset: 0.6 },
      { translate: "0 -2.5%", offset: 0.8 }, { translate: "0 0" }
    ], { duration: 1500, easing: "cubic-bezier(.3,.6,.35,1)" });
    const signTop = signImg.getBoundingClientRect().top;
    if (signTop > window.innerHeight) {          // not on screen yet: wait up above
      signImg.style.translate = "0 -125%";
      const io = new IntersectionObserver((e) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        signImg.style.translate = "";
        dropIn();
      }, { threshold: 0.01 });
      io.observe(sign);
    }

    // Tap the water: a little burst of bubbles rises from where you tapped
    // (FAQ only; the questions, links, pearls and sign keep their own taps).
    reefSec.addEventListener("click", (e) => {
      if (e.target.closest("button, a, .pearl, .reef__sign")) return;
      const R = reefSec.getBoundingClientRect();
      puff(signBubbles, e.clientX - R.left, e.clientY - R.top, 6, 26, 0.9);
    });

    // the pearls flare when you point at one or tap it, and let out a few bubbles
    document.querySelectorAll(".pearl").forEach((pearl) => {
      const flare = () => {
        const glow = pearl.animate([{ filter: "brightness(1)", scale: "1" }, { filter: "brightness(1.8)", scale: "1.6" },
          { filter: "brightness(1)", scale: "1" }], { duration: 900, easing: "ease-out" });
        const R = reefSec.getBoundingClientRect(), P = pearl.getBoundingClientRect();
        puff(signBubbles, P.left - R.left + P.width / 2, P.top - R.top + P.height / 3, 4, 14, 0.7);
        return glow;
      };
      pearl.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") flare(); });
      pearl.addEventListener("click", flare);
    });
  }

  const trail = document.createElement("div");       // the real bear's trail, under the bear
  trail.className = "faq__trail";
  trail.setAttribute("aria-hidden", "true");
  faq.insertBefore(trail, faq.firstChild);          // first, so the questions stay on top
  let trailAcc = 0;

  function setOpen(i) {
    openIdx = i;
    items.forEach((li, j) => {
      li.classList.toggle("is-open", j === i);
      buttons[j].setAttribute("aria-expanded", String(j === i));
    });
    layout();
  }

  // Center of each number circle, in .faq's coordinates.
  function markerCenters() {
    const f = faq.getBoundingClientRect();
    return buttons.map((b) => {
      const r = b.getBoundingClientRect();
      const m = getComputedStyle(b, "::after");
      const top = parseFloat(m.top) || 0;
      const left = parseFloat(m.left) || 0;
      const size = parseFloat(m.width) || 32;
      return { x: r.left - f.left + left + size / 2, y: r.top - f.top + top + size / 2, size };
    });
  }

  function layout() {
    const pts = markerCenters();
    if (!pts.length) return;

    // a dashed S-line, from number 1 down through each number in turn
    const p0 = pts[0];
    let d = `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`;
    const prefixes = [d];        // the line up to number 1, 2, 3...
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dy = b.y - a.y;
      const sway = a.size * 0.9 * (i % 2 ? 1 : -1);
      d += ` C${(a.x - sway).toFixed(1)} ${(a.y + dy * 0.4).toFixed(1)},` +
           ` ${(b.x + sway).toFixed(1)} ${(b.y - dy * 0.4).toFixed(1)},` +
           ` ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      prefixes.push(d);
    }
    pathParts = { d, prefixes };
    if (path) path.setAttribute("d", d);
    if (revealPath) revealPath.setAttribute("d", d);

    // where each number sits along the line (for the bear to swim to)
    const measure = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const lengths = prefixes.map((pd) => { measure.setAttribute("d", pd); return measure.getTotalLength(); });
    geo = { pts, lengths, L: lengths[lengths.length - 1] };
    wake();
  }

  // ----- The bear swims along the line -----
  // Its lantern is at 82.3% / 16.7% of the (mirrored) art; it sits just left
  // of the point on the line it's heading for. Eased toward that point every
  // frame (a slower, gentler follow for the mouse; tight while it leads the
  // line down), tilting a little as it moves up or down. The number it's next
  // to lights up. Sleeps when it has arrived.
  const pointAt = (len) => path.getPointAtLength(Math.max(0, Math.min(len, path.getTotalLength())));
  function pointAtY(y) {                      // the point on the line at height y
    const { pts, lengths, L } = geo;
    y = Math.max(pts[0].y, Math.min(pts[pts.length - 1].y, y));
    let lo = lengths[0], hi = L;              // the line only goes down after number 1
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      if (pointAt(mid).y < y) lo = mid; else hi = mid;
    }
    return pointAt((lo + hi) / 2);
  }
  function targetPoint() {
    const { pts, lengths } = geo;
    if (followTip) return pointAt(geo.L - (parseFloat(getComputedStyle(revealPath).strokeDashoffset) || 0));
    if (bear.classList.contains("is-away") || faq.classList.contains("is-hidden")) return pts[0];
    if (pointerY !== null) return pointAtY(pointerY);
    const i = focusIdx >= 0 ? focusIdx : openIdx >= 0 ? openIdx : 0;
    return pts[i];
  }
  let bx = null, by = 0, tilt = 0, lastT = 0, running = false;
  function tick(now) {
    running = false;
    if (!geo || !bear || !bearImg) return;
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
    lastT = now;
    const P = targetPoint();
    const W = bearImg.offsetWidth, H = bearImg.offsetHeight, size = geo.pts[0].size;
    // lantern at rest (no transform) vs. where it should be
    const tx = P.x - size / 2 - 4 - (bear.offsetLeft + W * 0.823);
    const ty = P.y - H * 0.167;
    const snap = calm || bx === null || bear.classList.contains("is-away");
    const k = snap ? 1 : 1 - Math.exp(-dt * (followTip ? 16 : 5));
    const vy = bx === null ? 0 : ty - by;
    if (bx === null) { bx = tx; by = ty; }
    const ox = bx, oy = by;
    bx += (tx - bx) * k;
    by += (ty - by) * k;
    // bubbles trail off it as it swims, more the faster it goes
    const moved = Math.hypot(bx - ox, by - oy);
    if (moved > 0.4) lastMoveT = now;
    if (moved > 1.5 && curious) fishLeave();       // the fish darts off when the bear moves
    if (!calm && !snap && moved > 0.8) {
      trailAcc += moved * 0.1;
      while (trailAcc >= 1) {
        trailAcc -= 1;
        puff(trail, bear.offsetLeft + bx + W * 0.5, bear.offsetTop + by + H * (by > oy ? 0.3 : 0.6), 1 + (Math.random() < 0.4 ? 1 : 0), W * 0.35);
      }
    }
    tilt += ((calm ? 0 : Math.max(-14, Math.min(14, vy * 0.6))) - tilt) * Math.min(1, k * 1.5);
    bear.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
    // light the number the lantern is next to
    const ly = by + H * 0.167;
    let lit = -1;
    geo.pts.forEach((p, j) => { if (Math.abs(p.y - ly) < p.size * 0.75) lit = j; });
    items.forEach((li, j) => li.classList.toggle("is-lit", j === lit));
    const moving = Math.abs(tx - bx) > 0.3 || Math.abs(ty - by) > 0.3 || Math.abs(tilt) > 0.2 || followTip;
    if (moving) wake();
  }
  function wake() {
    if (!running) { running = true; requestAnimationFrame(tick); }
  }

  // ----- A little fish drawn to the lantern -----
  // When the bear has stayed still for a few seconds, a small fish swims over
  // to look at its light, nibbling at it, and darts off (with a few bubbles)
  // as soon as the bear moves, or after a while. Not with reduced motion.
  let lastMoveT = performance.now(), curious = null, fishCooldown = 0;
  const lantern = () => {
    const W = bearImg.offsetWidth, H = bearImg.offsetHeight;
    return { x: bear.offsetLeft + bx + W * 0.823, y: bear.offsetTop + by + H * 0.167, W };
  };
  function fishLeave() {
    if (!curious || curious.leaving) return;
    curious.leaving = true;
    const f = curious, L = lantern();
    clearTimeout(f.timer);
    f.go && f.go.cancel();
    const from = getComputedStyle(f.el).transform;
    f.el.classList.remove("is-nibbling");
    f.el.animate([{ transform: from, opacity: 1 },
      { transform: `translate(${(L.x - L.W * 1.9).toFixed(0)}px, ${(L.y - L.W * 1.3).toFixed(0)}px) scaleX(-1)`, opacity: 0 }],
      { duration: 650, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards" }).onfinish = () => { f.el.remove(); };
    puff(trail, L.x - L.W * 0.12, L.y - L.W * 0.2, 3, 12, 0.6);
    curious = null;
    fishCooldown = performance.now() + 7000;
  }
  function fishVisit() {
    const L = lantern(), size = L.W * 0.33;
    const el = document.createElement("span");
    el.className = "lure-fish";
    el.style.width = `${size.toFixed(0)}px`;
    el.innerHTML = '<img src="assets/fish-2.png" alt="" />';
    faq.appendChild(el);                         // in front of the bear (z 3)
    const hx = L.x - size * 0.95, hy = L.y - size * 1.05;   // just above-left of the light, looking at it
    const go = el.animate([
      { transform: `translate(${(hx - L.W * 1.6).toFixed(0)}px, ${(hy - L.W * 1.1).toFixed(0)}px)`, opacity: 0 },
      { transform: `translate(${hx.toFixed(0)}px, ${hy.toFixed(0)}px)`, opacity: 1 }
    ], { duration: 1700, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
    curious = { el, go, leaving: false, timer: 0 };
    go.onfinish = () => {
      if (!curious || curious.el !== el) return;
      el.classList.add("is-nibbling");
      curious.timer = setTimeout(fishLeave, 5500);
    };
  }
  if (!calm) {
    let faqOnScreen = false;
    new IntersectionObserver((e) => { faqOnScreen = e[0].isIntersecting; }, { threshold: 0.2 }).observe(faq);
    setInterval(() => {
      const now = performance.now();
      if (curious || !geo || !faqOnScreen || document.hidden || now < fishCooldown) return;
      if (faq.classList.contains("is-hidden") || bear.classList.contains("is-away")) return;
      if (now - lastMoveT > 2800) fishVisit();
    }, 700);
  }

  // the mouse anywhere over the FAQ steers the bear (touch doesn't: there it
  // swims to the question you tap)
  const reefEl = document.querySelector(".reef") || faq;
  reefEl.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointerY = e.clientY - faq.getBoundingClientRect().top;
    wake();
  });
  reefEl.addEventListener("pointerleave", () => { pointerY = null; wake(); });

  buttons.forEach((b, i) => {
    b.addEventListener("click", () => setOpen(openIdx === i ? -1 : i));
    // keyboard focus only (a mouse click focuses the button too)
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { focusIdx = i; pointerY = null; wake(); } });
    b.addEventListener("blur", () => { focusIdx = -1; wake(); });
  });

  // ----- The bear's trip: floats in a bubble through the Sponsors sea, the
  // bubble pops, and it dives down to its spot by the questions -----
  // A stand-in bear rides in a page-level layer (.bear-trip) over the sea and
  // the reef while the real .faq__bear is hidden. Scrolling down from the
  // Sponsors moves the bubble from off the left edge toward the middle, just
  // above the FAQ (p goes 0 -> 1 as the FAQ's top edge climbs from the bottom
  // of the window to 40% down it). At p = 1 it pops and dives (once per
  // visit), then the real bear takes over. Skipped with reduced motion, or if
  // the page opens already past that point.
  const sea = document.querySelector(".sea");
  const reef = document.querySelector(".reef");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seamProgress = () => {
    const vh = window.innerHeight;
    return Math.min(1, Math.max(0, (vh - reef.getBoundingClientRect().top) / (vh * 0.6)));
  };
  // Decided once the page has loaded (and jumped to a #link or restored its
  // scroll position), so a link straight to the FAQ never hides the questions.
  // A link to the FAQ (or anything after it) skips it too: the page is still
  // smooth-scrolling there when it loads.
  function linkedPastSea() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    return !!el && (el === reef || reef.contains(el) ||
      !!(reef.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
  }
  function setupTrip() {
  if (bear && bearImg && sea && reef && !reduce && !linkedPastSea() && seamProgress() < 1 && "animate" in Element.prototype) {
    bear.classList.add("is-away");
    faq.classList.add("is-hidden");          // the questions wait for the bear
    items.forEach((li, i) => li.style.setProperty("--i", i));
    let revealed = false;
    // Draw the line along its length (a mask path's dash offset), stopping at
    // each number: the number pops in, then its question fades in, then the
    // line goes on to the next one. Slow and calm: about 1s per stretch.
    path.setAttribute("mask", "url(#faq-path-mask)");
    let L = 0;
    const hideLine = () => {
      L = path.getTotalLength();
      revealPath.style.strokeDasharray = `${L} 100000`;   // one dash, then nothing
      revealPath.style.strokeDashoffset = `${L}`;
    };
    hideLine();
    function finishReveal() {
      followTip = false;
      path.removeAttribute("mask");
      revealPath.style.strokeDasharray = revealPath.style.strokeDashoffset = "";
      faq.classList.remove("is-hidden");
      items.forEach((li) => li.classList.remove("is-dot", "is-in"));
      layout();
    }
    async function reveal(instant) {
      if (revealed) return;
      revealed = true;
      if (instant) { finishReveal(); return; }
      layout();
      hideLine();
      const measure = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const lengths = pathParts.prefixes.map((pd) => { measure.setAttribute("d", pd); return measure.getTotalLength(); });
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      let at = 0;                            // how much of the line is drawn
      for (let i = 0; i < items.length; i++) {
        const to = lengths[i];
        // number 1 appears where the bear lands; from there the bear swims
        // the line down, drawing it as it goes
        followTip = i > 0;
        wake();
        if (to > at) {
          await revealPath.animate(
            [{ strokeDashoffset: `${L - at}px` }, { strokeDashoffset: `${L - to}px` }],
            { duration: 1300, easing: "cubic-bezier(.45,0,.4,1)", fill: "forwards" }).finished;
        } else {
          await wait(350);                   // a short beat after landing
        }
        revealPath.style.strokeDashoffset = `${L - to}px`;
        at = to;
        items[i].classList.add("is-dot");    // the number pops in...
        await wait(280);
        items[i].classList.add("is-in");     // ...then its question fades in
        await wait(i < items.length - 1 ? 520 : 1100);
      }
      finishReveal();
    }
    // keyboard users never wait: tabbing into the questions shows them now
    faq.addEventListener("focusin", () => reveal(true), { once: true });
    const trip = document.createElement("div");
    trip.className = "bear-trip";
    trip.setAttribute("aria-hidden", "true");
    trip.innerHTML = '<div class="bear-trip__rider"><div class="bear-trip__bob">' +
      '<img class="bear-trip__bear" src="assets/faq-bear.webp" alt="" />' +
      '<div class="bear-trip__bubble"></div></div></div>';
    document.body.appendChild(trip);
    const rider = trip.querySelector(".bear-trip__rider");
    const bob = trip.querySelector(".bear-trip__bob");
    const bubble = trip.querySelector(".bear-trip__bubble");
    let D = 0, W = 0, layerTop = 0, seamY = 0, done = false, ticking = false;
    const ease = (t) => 1 - Math.pow(1 - t, 3);

    function place() {                       // layer over the sea + reef, sizes from the real bear
      const seaTop = sea.getBoundingClientRect().top + window.scrollY;
      layerTop = seaTop;
      seamY = reef.getBoundingClientRect().top + window.scrollY - seaTop;   // the edge, in layer px
      trip.style.top = `${seaTop.toFixed(0)}px`;
      trip.style.height = `${(sea.offsetHeight + reef.offsetHeight).toFixed(0)}px`;
      W = bearImg.offsetWidth || 150;
      D = W * 1.5;                           // the bubble is a bit bigger than the bear
      rider.style.width = rider.style.height = `${D.toFixed(0)}px`;
      rider.style.setProperty("--bw", `${W.toFixed(0)}px`);
    }
    function floatPos(p) {                   // where the bubble is at progress p (layer px)
      const vw = document.documentElement.clientWidth;
      const e = ease(p);
      const x = -D + e * (vw * 0.46 - D / 2 + D);
      // swims across, nearly level, low enough to stay clear of the sponsor
      // logos (it can dip over the edge into the FAQ: the layer spans both)
      // (on phones the logos come closer to the edge, so it rides lower, across it)
      const lift = vw < 760 ? 0.3 : 0.62;
      const y = seamY - D * lift + Math.sin(p * Math.PI * 3) * D * 0.03;
      return { x, y };
    }
    function update() {
      ticking = false;
      if (done) return;
      const p = seamProgress();
      const { x, y } = floatPos(p);
      rider.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      if (p >= 1) popAndDive(x, y);
    }
    function popAndDive(x, y) {
      done = true;
      window.removeEventListener("scroll", onScroll);
      // pop: the bubble wobbles (squash and stretch), then bursts: it
      // flashes and vanishes, a ring rushes out, short chalky "pop" strokes
      // shoot out around it and little droplets scatter
      const POP = 170;                       // ms of wobble before the burst
      bubble.animate([
        { transform: "scale(1)", opacity: .9 },
        { transform: "scale(1.08, .92)", opacity: .9, offset: 0.4 },
        { transform: "scale(.95, 1.06)", opacity: .95, offset: 0.75 },
        { transform: "scale(1.04)", opacity: 1 }
      ], { duration: POP, easing: "ease-in-out", fill: "forwards" }).onfinish = () => {
        bubble.animate([{ transform: "scale(1.04)", opacity: 1, filter: "brightness(1.6)" },
                        { transform: "scale(1.3)", opacity: 0, filter: "brightness(1)" }],
          { duration: 180, easing: "ease-out", fill: "forwards" });
        const ring = document.createElement("div");
        ring.className = "bear-trip__ring";
        bob.appendChild(ring);
        ring.animate([{ transform: "scale(1)", opacity: .9 }, { transform: "scale(1.65)", opacity: 0 }],
          { duration: 420, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }).onfinish = () => ring.remove();
        for (let i = 0; i < 10; i++) {       // pop strokes
          const a = (i / 10) * 360 + (i % 2) * 12;
          const len = D * (i % 2 ? 0.09 : 0.14);
          const line = document.createElement("div");
          line.className = "bear-trip__spark";
          line.style.height = `${len.toFixed(0)}px`;
          line.style.left = `${(D / 2 - 1.5).toFixed(0)}px`;
          line.style.top = `${(D / 2 - len / 2).toFixed(0)}px`;
          bob.appendChild(line);
          line.animate([
            { transform: `rotate(${a}deg) translateY(${(-D * 0.5).toFixed(0)}px) scaleY(1)`, opacity: 1 },
            { transform: `rotate(${a}deg) translateY(${(-D * 0.8).toFixed(0)}px) scaleY(.3)`, opacity: 0 }
          ], { duration: 360, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }).onfinish = () => line.remove();
        }
        for (let i = 0; i < 9; i++) {        // droplets
          const a = (i / 9) * Math.PI * 2 + 0.3;
          const s = D * (0.06 + (i % 3) * 0.035);
          const drop = document.createElement("div");
          drop.className = "bear-trip__drop";
          drop.style.width = `${s.toFixed(0)}px`;
          drop.style.left = `${(D / 2 - s / 2).toFixed(0)}px`;
          drop.style.top = `${(D / 2 - s / 2).toFixed(0)}px`;
          bob.appendChild(drop);
          const dx = Math.cos(a) * D * 0.8, dy = Math.sin(a) * D * 0.8 - D * 0.25;
          drop.animate([{ transform: "translate(0,0) scale(.6)", opacity: .9 },
                        { transform: `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px) scale(1)`, opacity: 0 }],
            { duration: 700, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }).onfinish = () => drop.remove();
        }
      };
      // dive: turn to face straight down (the art faces right, so +80deg
      // points its nose down), swim down to question 1, then level out
      bob.style.animation = "none";
      const r = bearImg.getBoundingClientRect();
      const tx = r.left + r.width / 2 - D / 2;
      const ty = r.top + window.scrollY - layerTop + r.height / 2 - D / 2;
      const T = (px, py, deg) => `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) rotate(${deg}deg)`;
      const dive = rider.animate([
        { transform: T(x, y, 0), easing: "ease-out" },
        { transform: T(x, y - D * 0.1, 80), offset: 0.22, easing: "cubic-bezier(.5,0,.3,1)" },   // turn nose-down
        { transform: T(x + (tx - x) * 0.85, y + (ty - y) * 0.9, 80), offset: 0.78, easing: "ease-out" }, // swim down
        { transform: T(tx, ty, 0) }                                                                  // level out by question 1
      ], { duration: 2000, delay: POP + 120, fill: "forwards" });
      // bubbles stream up off the bear as it dives, more the faster it goes
      let lastX = null, lastY = 0, acc = 0;
      (function stream() {
        if (dive.playState === "finished") return;
        const lr = trip.getBoundingClientRect(), rr = rider.getBoundingClientRect();
        const cx = rr.left - lr.left + rr.width / 2, cy = rr.top - lr.top + rr.height / 2;
        if (lastX !== null) {
          acc += Math.hypot(cx - lastX, cy - lastY) * 0.12;
          while (acc >= 1) { acc -= 1; puff(trip, cx, cy - D * 0.15, 3, W * 0.55); }
        }
        lastX = cx; lastY = cy;
        requestAnimationFrame(stream);
      })();
      dive.onfinish = () => {                // hand over to the real bear, then grow the questions
        bear.classList.remove("is-away");
        rider.style.visibility = "hidden";
        setTimeout(() => trip.remove(), 1800);   // let the last trail bubbles float away
        layout();
        reveal(false);
      };
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    place();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { if (!done) { place(); update(); } });
    if (!bearImg.complete) bearImg.addEventListener("load", () => { if (!done) { place(); update(); } });
  }
  }
  const afterLoad = () => requestAnimationFrame(() => requestAnimationFrame(setupTrip));
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });

  // Small bubbles rising from the reef up into the sea: drawn twice,
  // identically, in .reef-rise--reef and .reef-rise--sea (see styles.css).
  const reefRise = document.querySelectorAll(".reef-rise");
  if (reefRise.length) {
    const R = (i, n) => ((Math.sin(i * 33.71 + n * 12.17) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 6; i++) {
      const t = 14 + R(i, 1) * 9;                 // 14-23 s for the whole rise
      const style = `--x:${(6 + i * 15.5 + R(i, 2) * 7).toFixed(1)};--s:${(3.5 + R(i, 3) * 4).toFixed(1)};` +
        `--t:${t.toFixed(1)}s;--d:-${(R(i, 4) * t).toFixed(1)}s;--w:${(2.6 + R(i, 5) * 2).toFixed(1)}s`;
      reefRise.forEach((layer) => {
        const b = document.createElement("div");
        b.className = "rise-bubble";
        b.style.cssText = style;
        layer.appendChild(b);
      });
    }
  }

  if ("ResizeObserver" in window) new ResizeObserver(layout).observe(list);
  window.addEventListener("resize", layout);
  if (bearImg && !bearImg.complete) bearImg.addEventListener("load", layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();
})();
// ---------- About scene ----------
// Its own block, so a problem here can't stop anything else on the page.
// Everything sits in its place (nothing flies in); wide, the scene holds
// still on screen for a short stretch of scrolling, then scrolls on:
// Roaree on his rock, the little rocks, the stat bubbles and the message in
// a bottle are simply there, with only their gentle idle loops (CSS). The
// one thing that happens: once the scroll is well into view, the bottle
// uncorks, the scroll slides out and unrolls, and the letter writes itself
// in (on a short timer; see "the letter writes itself in"); it rolls back
// in once it's below the window again.
// Wide screens show the scene side by side (Roaree left, the letter right);
// phones and short windows stack it in one column (flowQuery).
// p = how far you are through #about after its top reaches the top of the
// window (0) until its bottom reaches the bottom (1): the water drifts a
// little (parallax) the whole way, so scrolling still feels alive while the
// scene holds; then over the open water below the scene the background
// fades into Tracks' light blue (--end).
// Reduced motion: the scroll is simply open and the letter written.
(() => {
  const about = document.querySelector(".about");
  if (!about) return;
  const flowQuery = window.matchMedia("(max-width: 759px), (max-height: 559px), (max-width: 1023px) and (max-height: 719px), (max-aspect-ratio: 1/1), (prefers-reduced-motion: reduce)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const seg = (v, a, b) => clamp01((v - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  let seed = 20270206;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ----- generated bubbles (same pattern every visit) -----
  const rising = about.querySelector(".about__rising");
  for (let i = 0; i < 14; i++) {
    const b = document.createElement("span");
    b.className = "about-rise";
    const t = 12 + rand() * 10;
    b.style.cssText = `--x:${((i / 14) * 100 + rand() * 5).toFixed(1)};--s:${Math.round(14 + rand() * 40)};` +
      `--t:${t.toFixed(1)}s;--d:-${(rand() * t).toFixed(1)}s;--w:${Math.round(8 + rand() * 18)}px`;
    rising.appendChild(b);
  }

  // ----- split text into letters / words -----
  // Screen readers get the plain text (sr-only); the animated copy is hidden.
  const splits = [];
  about.querySelectorAll("[data-split]").forEach((el) => {
    const mode = el.dataset.split, text = el.textContent.trim();
    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = text;
    const vis = document.createElement("span");
    vis.setAttribute("aria-hidden", "true");
    const units = [];
    const add = (str, cls) => {
      const s = document.createElement("span");
      s.className = "split-unit " + cls;
      s.textContent = str;
      s._r = (rand() - .5) * 50;               // letters wobble in at an angle
      units.push(s);
      vis.appendChild(s);
    };
    if (mode === "chars") {
      for (const ch of text) ch === " " ? vis.append(" ") : add(ch, "split-char");
    } else {
      text.split(/\s+/).forEach((w, i) => { if (i) vis.append(" "); add(w, "split-word"); });
    }
    el.textContent = "";
    el.append(sr, vis);
    splits.push({ el, mode, units, from: +el.dataset.from, to: +el.dataset.to });
  });

  const card = about.querySelector(".about__card");
  const hold = about.querySelector(".about__hold");
  const scroll = about.querySelector(".scroll");
  const bottle = about.querySelector(".bottle");
  const roaree = about.querySelector(".about__roaree");
  // things that fade in with the letter: the FAQ link
  const pieces = [...about.querySelectorAll(".scroll__actions")].map((el) => ({
    el, from: +el.dataset.from, to: +el.dataset.to, kind: "fade",
  }));

  let wide = !flowQuery.matches;     // the side-by-side scene (else one column)

  // the message in a bottle: opens once it's well into view (the note slides
  // away inside the glass, the scroll slides out of the mouth and unrolls;
  // the steps are CSS transitions) and rolls back in once it's below the
  // window. Click the bottle for bubbles.
  const mouthOf = (b) => {
    // the mouth is at the top of the upright drawing (47.7% of its height
    // above the centre), turned by --tilt around the bottle's centre
    const art = b.querySelector(".bottle__art") || b;
    const r = b.getBoundingClientRect();
    const t = (parseFloat(getComputedStyle(b).getPropertyValue("--tilt")) || 0) * Math.PI / 180;
    const m = art.offsetHeight * .477;
    return [r.left + r.width / 2 + m * Math.sin(t), r.top + r.height / 2 - m * Math.cos(t)];
  };
  let isOpen = false;
  // phones: the bottom roller slides down by the scroll's height
  let sh = "";
  const measureScroll = () => {
    if (wide) return;
    const v = scroll.offsetHeight + "px";
    if (v !== sh) { sh = v; scroll.style.setProperty("--sh", v); }
  };
  function setOpen(open) {
    if (open === isOpen) return;
    isOpen = open;
    if (open) measureScroll();
    scroll.classList.toggle("is-open", open);
    bottle.classList.toggle("is-open", open);
    if (open) { const [x, y] = mouthOf(bottle); blowAt(x, y, 6); }   // pop!
    setLetter(open);
  }

  // ----- the letter writes itself in -----
  // Once the scroll is out and unrolling, its lines write in on their own,
  // on a short timer instead of the scroll position, so you can just stop
  // and read. The clock runs 0 -> 1 over WRITE ms (after a short wait for
  // the unroll) and the lines' data-from / data-to windows (.12-.62) are
  // spread over it, so they still come in order: "Who is ADI?", its words,
  // "About DevFest", its words, the FAQ link. Rolled back up, the words fade
  // out quickly.
  const WRITE = 2800, WRITE_PHONE = 1000;      // phones: quicker, so it's readable right away
  let letter = 0, letterGoal = 0, letterStart = 0, letterRaf = 0, letterLast = 0;
  let drawnLp = -1, phoneIn = null;
  // phones / one column: whole blocks fade up in turn, by CSS (see styles.css,
  // "the letter's opening runs on the GPU"), instead of word by word in JS
  const blocks = [...splits.map((sp) => sp), ...pieces].sort((a, b) => a.from - b.from).map((x) => x.el);
  function phoneLetter() {
    const on = letterGoal === 1 || reduceMotion.matches;
    if (on === phoneIn) return;
    phoneIn = on;
    for (const sp of splits) sp.units.forEach((u) => setUnit(u, 1, sp.mode));   // words themselves fully shown
    blocks.forEach((el, i) => {
      el.style.transitionDelay = on ? (.45 + i * .13).toFixed(2) + "s" : "0s";
      el.classList.toggle("is-in", on);
    });
  }
  function drawLetter() {
    if (!wide) { phoneLetter(); return; }
    const lp = reduceMotion.matches ? 1 : .12 + .5 * letter;
    if (lp === drawnLp) return;                 // nothing changed (e.g. just scrolling)
    drawnLp = lp;
    for (const s of splits) {
      const t = seg(lp, s.from, s.to), n = s.units.length, w = s.mode === "chars" ? 3 : 6;
      s.units.forEach((u, i) => setUnit(u, clamp01((t * (n + w) - i) / w), s.mode));
    }
    for (const pc of pieces) {
      if (pc.kind !== "fade") continue;
      const t = seg(lp, pc.from, pc.to);
      pc.el.style.opacity = t;
      pc.el.style.transform = t < 1 ? `translateY(${((1 - t) * 1.2).toFixed(2)}em)` : "";
      pc.el.style.pointerEvents = t < .5 ? "none" : "";
    }
  }
  function tickLetter(now) {
    const dt = letterLast ? now - letterLast : 0;
    letterLast = now;
    if (letterGoal) { if (now >= letterStart) letter = Math.min(1, letter + dt / (wide ? WRITE : WRITE_PHONE)); }
    else letter = Math.max(0, letter - dt / 400);
    drawLetter();
    letterRaf = letter !== letterGoal ? requestAnimationFrame(tickLetter) : 0;
    if (!letterRaf) letterLast = 0;
  }
  function setLetter(open) {
    letterGoal = open ? 1 : 0;
    if (!wide) { drawLetter(); return; }        // phones: CSS does the timing
    // wait for the unroll to start (wide, it first slides out of the bottle)
    // (phones: as the quick unroll finishes, so the two don't compete)
    if (open) letterStart = performance.now() + (wide ? 1050 : 500);
    if (!letterRaf) { letterLast = 0; letterRaf = requestAnimationFrame(tickLetter); }
  }

  // wide: if the open scroll wouldn't fit under the top of the window
  // (narrower windows), shrink the card's font-size a little (all of its
  // sizes are in em); never below 12px
  // The open letter has to end above the turtle's lane along the bottom (so
  // it never swims behind the paper); if it would not, the letter's type
  // is scaled down a little until it does.
  const turtleEl = document.querySelector(".turtle");
  const dfLogo = document.querySelector(".df-logo");
  function fitCard() {
    card.style.fontSize = "";
    card.style.marginTop = "";
    if (!wide) return;
    const vh = window.innerHeight;
    // The DF logo is fixed in the top right corner. If the bottle (top right
    // of the card) would sit under it while the scene holds, move the card
    // down just enough (14px spare for the bottle's bob); the fit below then
    // shrinks it if that pushes the letter too low.
    if (dfLogo) {
      const L = dfLogo.getBoundingClientRect();
      const bx = card.offsetLeft + bottle.offsetLeft, by = card.offsetTop + bottle.offsetTop;
      const under = bx < L.right + 8 && bx + bottle.offsetWidth > L.left - 8;
      const need = Math.ceil(L.bottom + 14 - by);
      if (under && need > 0) card.style.marginTop = need + "px";
    }
    // the turtle's highest point: bottom 3vh, rising 1.6vh, bobbing 6px
    const floor = turtleEl ? vh * (.97 - .016 - .015) - turtleEl.offsetHeight - 6 : vh * .96;
    // (the text rewraps as it shrinks, so search for the largest size that fits)
    const fits = () => card.offsetTop + scroll.offsetTop + scroll.offsetHeight + parseFloat(getComputedStyle(card).fontSize) <= floor;
    if (fits()) return;
    let lo = 12, hi = parseFloat(getComputedStyle(card).fontSize);
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      card.style.fontSize = mid.toFixed(2) + "px";
      if (fits()) lo = mid; else hi = mid;
    }
    card.style.fontSize = lo.toFixed(2) + "px";
  }

  // Roaree's rock: all of the drawing, fitted to the screen height, when
  // wide; on phones just the rock, its little rocks and Roaree, centred
  // (x -28..604, y 350..940; the same 600 / 560 shape as the box in
  // styles.css)
  const denArt = about.querySelector(".about__den-art");
  const fitDen = () => {
    if (!denArt) return;
    denArt.setAttribute("viewBox", wide ? "0 0 600 1000" : "-28 350 632 590");
    denArt.setAttribute("preserveAspectRatio", wide ? "xMinYMid meet" : "xMinYMin slice");
  };
  fitDen();

  function setUnit(u, t, mode) {
    const q = Math.round(t * 40) / 40;            // skip tiny changes
    if (u._q === q) return;
    u._q = q;
    if (q >= 1) { u.style.cssText = ""; return; }
    u.style.opacity = q;
    if (mode === "chars") {
      u.style.transform = `translateY(${((1 - q) * .6).toFixed(3)}em) scale(${(.85 + .15 * q).toFixed(3)})`;
    } else {
      u.style.transform = `translateY(${((1 - q) * .55).toFixed(3)}em)`;
      // the soft blur only when wide (redrawing blurred text is costly on phones)
      u.style.filter = q > 0 && wide ? `blur(${((1 - q) * 4).toFixed(1)}px)` : "";
    }
  }

  function update() {
    ticking = false;
    const vh = window.innerHeight;
    const r = about.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;   // off screen: nothing to do
    const total = Math.max(1, about.offsetHeight - vh);
    const p = clamp01(-r.top / total);
    // wide: the scene holds still first (.about__hold), then the open water
    // below it fades into Tracks; in one column it's just the end of the
    // long page
    const held = wide ? clamp01((hold.offsetHeight - vh) / total) : 0;
    const end = wide ? smooth(seg(p, held + .15 * (1 - held), 1)) : seg(p, .9, 1);
    about.style.setProperty("--p", p.toFixed(4));
    about.style.setProperty("--end", end.toFixed(4));

    // the letter's words + FAQ link (on their own timer; see setLetter)
    drawLetter();
    if (reduceMotion.matches) return;

    // the scroll unrolls and writes itself in once it's well into view
    // (wide: it rolls back in once it's below the window again; phones /
    // one column: once open it stays open, so it never replays)
    const st = scroll.getBoundingClientRect().top;
    if (st < vh * .78) setOpen(true);
    else if (st > vh && wide) setOpen(false);
  }

  // ----- Bubble play -----
  // Click a rising bubble to pop it:
  // a ring + droplets, and it comes back a few seconds later. Stat bubbles
  // pop too (the words hang in the water) and blow back up with a jelly
  // bounce; they also lean away from the mouse. Click the open water to blow
  // a few bubbles from that spot; click Roaree and he wiggles and blows some.
  // Effects live in .about__fx (in the sticky front layer).
  const fx = about.querySelector(".about__fx");
  const fore = about.querySelector(".about__fore");
  const make = (cls) => { const d = document.createElement("i"); d.className = cls; return d; };

  function popAt(cx, cy, size) {
    const r = fore.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    const ring = make("fx-ring");
    ring.style.width = ring.style.height = size + "px";
    fx.appendChild(ring);
    const at = `translate(${x - size / 2}px, ${y - size / 2}px)`;
    ring.animate([{ transform: at + " scale(.7)", opacity: 1 }, { transform: at + " scale(1.5)", opacity: 0 }],
      { duration: 380, easing: "ease-out" }).onfinish = () => ring.remove();
    if (reduceMotion.matches) return;
    const n = 7 + Math.round(size / 40);
    for (let i = 0; i < n; i++) {
      const d = make("fx-drop");
      fx.appendChild(d);
      const a = (i / n) * Math.PI * 2 + Math.random() * .5, dist = size * (.45 + Math.random() * .5), s = .5 + Math.random() * .9;
      d.animate([
        { transform: `translate(${x}px, ${y}px) scale(${s})`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * dist}px, ${y + Math.sin(a) * dist + 14}px) scale(${s * .3})`, opacity: 0 },
      ], { duration: 420 + Math.random() * 260, easing: "cubic-bezier(.2, .8, .4, 1)" }).onfinish = () => d.remove();
    }
  }

  function blowAt(cx, cy, count) {
    if (reduceMotion.matches || fx.childElementCount > 150) return;
    const r = fore.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    for (let i = 0; i < count; i++) {
      const b = make("fx-bubble"), s = 10 + Math.random() * 26;
      b.style.width = s + "px";
      fx.appendChild(b);
      const rise = 160 + Math.random() * 260, drift = (Math.random() - .5) * 80;
      const x0 = x - s / 2 + (Math.random() - .5) * 16, y0 = y - s / 2;
      b.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.3)`, opacity: 0 },
        { transform: `translate(${x0 + drift * .3}px, ${y0 - rise * .2}px) scale(1)`, opacity: .95, offset: .15 },
        { transform: `translate(${x0 - drift * .4}px, ${y0 - rise * .6}px) scale(1)`, opacity: .9, offset: .6 },
        { transform: `translate(${x0 + drift}px, ${y0 - rise}px) scale(1.05)`, opacity: 0 },
      ], { duration: 1600 + Math.random() * 1400, delay: i * 90, easing: "ease-out", fill: "backwards" }).onfinish = () => b.remove();
    }
  }

  function popBubble(el, backAfter) {
    const r = el.getBoundingClientRect();
    popAt(r.left + r.width / 2, r.top + r.height / 2, r.width);
    el.classList.remove("is-back");
    el.classList.add("is-popped");
    setTimeout(() => {
      el.classList.add("is-back");
      el.classList.remove("is-popped");
      setTimeout(() => el.classList.remove("is-back"), 700);
    }, backAfter);
  }

  function popStat(b) {
    if (b.classList.contains("is-burst")) return;
    const r = b.getBoundingClientRect();
    popAt(r.left + r.width / 2, r.top + r.height / 2, r.width * .9);
    b.classList.remove("is-reform");
    b.classList.add("is-burst");
    setTimeout(() => {
      b.classList.remove("is-burst");
      void b.offsetWidth;                        // restart the reform animation
      b.classList.add("is-reform");
    }, 1100);
  }
  about.addEventListener("animationend", (e) => {
    if (e.animationName === "stat-reform") e.target.classList.remove("is-reform");
  });

  about.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("a, button")) return;                       // links work as usual
    const b = t.closest(".bottle");
    if (b) { const [x, y] = mouthOf(b); blowAt(x, y, 4); return; }   // the bottle: bubbles from its mouth
    if (t.matches(".about-rise, .about__dots i")) { popBubble(t, 2500); return; }
    if (t.matches(".fore-bubble")) { popBubble(t, 4500); return; }
    const stat = t.closest(".stat__bubble");
    if (stat) { popStat(stat); return; }
    const turtle = t.closest(".turtle");
    if (turtle) {                                             // the turtle: a spin + bubbles
      turtle.classList.remove("is-happy");
      void turtle.offsetWidth;
      turtle.classList.add("is-happy");
      clearTimeout(turtle._happy);
      turtle._happy = setTimeout(() => turtle.classList.remove("is-happy"), 1500);
      const h = turtle.querySelector(".turtle__head").getBoundingClientRect();
      const s = turtle.querySelector(".turtle__shell").getBoundingClientRect();
      const right = h.left + h.width / 2 > s.left + s.width / 2;   // which way it faces
      blowAt(right ? h.right - h.width * .08 : h.left + h.width * .08, h.top + h.height * .3, 6);
      return;
    }
    if (t === roaree) {
      roaree.classList.remove("is-waving");
      void roaree.offsetWidth;
      roaree.classList.add("is-waving");
      const r = roaree.getBoundingClientRect();
      blowAt(r.left + r.width * .227, r.top + r.height * .47, 6);   // his mouth
      return;
    }
    if (t.closest(".scroll")) return;                         // reading / selecting text
    blowAt(e.clientX, e.clientY, 5 + Math.floor(Math.random() * 3));
  });

  // stat bubbles lean away from the mouse
  const statBubbles = [...about.querySelectorAll(".stat__bubble")];
  let mx = -1e4, my = -1e4, leanQueued = false;
  function lean() {
    leanQueued = false;
    for (const b of statBubbles) {
      const r = b.getBoundingClientRect();
      const dx = r.left + r.width / 2 - mx, dy = r.top + r.height / 2 - my, d = Math.hypot(dx, dy), R = r.width * 1.1;
      if (d < R && d > 1) {
        const f = (1 - d / R) * 22;
        b.style.setProperty("--nx", (dx / d * f).toFixed(1) + "px");
        b.style.setProperty("--ny", (dy / d * f).toFixed(1) + "px");
      } else {
        b.style.removeProperty("--nx");
        b.style.removeProperty("--ny");
      }
    }
  }
  about.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduceMotion.matches) return;
    mx = e.clientX; my = e.clientY;
    if (!leanQueued) { leanQueued = true; requestAnimationFrame(lean); }
  });
  about.addEventListener("pointerleave", () => { mx = my = -1e4; lean(); });

  let ticking = false;
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  // switching between the wide scene and one column: start fresh
  function onMode() {
    wide = !flowQuery.matches;
    for (const el of [card, scroll]) el.removeAttribute("style");
    for (const pc of pieces) pc.el.style.transform = pc.el.style.opacity = pc.el.style.pointerEvents = "";
    fitDen();
    fitCard();
    for (const s of splits) s.units.forEach((u) => { u._q = undefined; });
    drawnLp = -1; phoneIn = null; sh = "";       // redraw the letter for the new layout
    for (const el of blocks) { el.classList.remove("is-in"); el.style.transitionDelay = ""; }
    measureScroll();
    request();
  }
  if (flowQuery.addEventListener) flowQuery.addEventListener("change", onMode);

  // only animate the CSS loops (sparkles, bubbles, Roaree) while on screen
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => about.classList.toggle("is-visible", e.isIntersecting)).observe(about);
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => { fitCard(); measureScroll(); request(); });
  if (document.fonts) document.fonts.ready.then(() => { fitCard(); request(); });
  fitCard();
  update();
})();


// ---------- Hero intro: the drawing paints itself in (first visit) ----------
// The little script in <head> sets html.intro-on on a first visit (or with
// ?intro in the URL), which hides the finished drawing behind paper (.intro).
// Here the drawing's own layers (assets/hero/, exported from the Procreate
// file) are painted back in through moving masks:
//   0.0s  pencil lines sweep in from the left
//   0.9s  the blue sky soaks down from the top (with a darker wet edge)
//   1.5s  the water spreads out, color wicks up into the buildings, bushes bloom
//   2.3s  the blimp flies in from the right; the ribbon draws itself behind it
//   3.0s  the labels ink in, one building at a time; then the sparkles
//   ~4.6s the finished drawing (identical) takes over and the paper fades away
// A click, key, wheel, touch or scroll skips straight to the end. It's
// remembered (localStorage) so it plays once; if the layers take too long to
// load it's skipped. Its own block, so a problem here can't break the page.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("intro-on")) return;
  const stage = document.querySelector(".hero .stage");
  const blimp = stage && stage.querySelector(".blimp");
  const anchor = stage && stage.querySelector(".hotspots");
  const end = () => root.classList.remove("intro-on", "intro-sky");
  if (!stage || !blimp || !anchor || window.scrollY > 40) { end(); return; }

  const DIR = "assets/hero/";
  // label positions, % of the art (left, top, width, height), left to right
  const LABELS = [
    ["tracks", 47.02, 55.83, 1.69, 18.78], ["about", 47.36, 81.0, 7.39, 2.92],
    ["schedule", 65.83, 27.14, 1.67, 22.83], ["sponsors", 71.89, 61.53, 1.61, 22.86],
    ["speakers", 80.73, 51.92, 1.75, 26.06], ["faq", 87.2, 48.72, 1.78, 8.69],
    ["judges", 93.09, 64.92, 1.84, 19.44]
  ];

  // smooth value noise (seeded, so the paint spreads the same way every time)
  const hash = (x, y, s) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  };
  const vnoise = (x, y, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, s) => { let f = 0, amp = .5, fr = 1; for (let o = 0; o < 4; o++) { f += amp * vnoise(x * fr, y * fr, s + o * 17); amp *= .5; fr *= 2.03; } return f; };
  // where each layer paints first (0) to last (1)
  const MAPS = {
    lines:     (x, y) => x * .88 + fbm(x * 9, y * 5, 3) * .12,
    sky:       (x, y) => y * .55 + fbm(x * 5, y * 2.8, 11) * .45,
    water:     (x, y) => fbm(x * 6, y * 3, 41) * .7 + Math.abs(x - .5) * .3,
    buildings: (x, y) => (1 - y) * .55 + fbm(x * 7, y * 3.5, 29) * .45,
    bushes:    (x, y) => fbm(x * 10, y * 5, 53),
    ribbon:    (x, y) => (1 - x) * .93 + fbm(x * 8, y * 4, 67) * .07
  };

  const intro = document.createElement("div");
  intro.className = "intro"; intro.setAttribute("aria-hidden", "true");
  stage.insertBefore(intro, anchor);

  // One layer painted in through a soft, noisy mask (computed small, scaled up).
  const MW = 320, MH = 180;
  class Reveal {
    constructor(name, edge, wet) {
      this.edge = edge; this.wet = wet; this.t = 0;
      this.img = new Image(); this.img.decoding = "async"; this.img.src = DIR + name + ".webp";
      this.canvas = document.createElement("canvas"); intro.appendChild(this.canvas);
      this.ctx = this.canvas.getContext("2d");
      this.mask = document.createElement("canvas"); this.mask.width = MW; this.mask.height = MH;
      this.mctx = this.mask.getContext("2d"); this.mdata = this.mctx.createImageData(MW, MH);
      if (wet) {
        this.band = document.createElement("canvas"); this.band.width = MW; this.band.height = MH;
        this.bctx = this.band.getContext("2d"); this.bdata = this.bctx.createImageData(MW, MH);
        this.tmp = document.createElement("canvas");
      }
      const f = MAPS[name], m = new Float32Array(MW * MH); let lo = Infinity, hi = -Infinity;
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        const v = f(x / (MW - 1), y / (MH - 1)); m[y * MW + x] = v; if (v < lo) lo = v; if (v > hi) hi = v;
      }
      for (let i = 0; i < m.length; i++) m[i] = (m[i] - lo) / (hi - lo || 1);
      this.map = m;
    }
    set(t) {
      t = Math.max(0, Math.min(1, t));
      if (t === this.t && this.drawn) return;
      this.t = t; this.drawn = true; this.draw();
    }
    draw() {
      // Only the part of the art that's on screen is painted: on phones the
      // art is several screens wide (it pans), so painting all of it every
      // frame would be wasted work. View = the slice x0..x1 (0-1) of the art;
      // the canvas covers just that slice, at most ~1.2M pixels.
      const r = stage.getBoundingClientRect(), v = stage.parentElement.getBoundingClientRect();
      const x0 = Math.max(0, (v.left - r.left) / r.width), x1 = Math.min(1, (v.right - r.left) / r.width), fw = Math.max(.01, x1 - x0);
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = r.width * fw, cssH = r.height;
      dpr = Math.min(dpr, Math.sqrt(1.2e6 / Math.max(1, cssW * cssH)));
      const W = Math.max(2, Math.round(Math.min(cssW * dpr, 1920))), H = Math.max(2, Math.round(W * cssH / cssW));
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; if (this.tmp) { this.tmp.width = W; this.tmp.height = H; } }
      if (this.x0 !== x0 || this.fw !== fw) {
        this.x0 = x0; this.fw = fw;
        this.canvas.style.left = (x0 * 100).toFixed(3) + "%"; this.canvas.style.width = (fw * 100).toFixed(3) + "%";
      }
      const ctx = this.ctx, nw = this.img.naturalWidth, nh = this.img.naturalHeight;
      const art = (c, img, iw, ih) => c.drawImage(img, x0 * iw, 0, fw * iw, ih, 0, 0, W, H);   // the visible slice of a full-art image
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
      if (this.t <= 0 || !nw) return;
      if (this.t >= 1) { art(ctx, this.img, nw, nh); return; }
      const e = this.edge, th = this.t * (1 + e), d = this.mdata.data, m = this.map, bd = this.wet ? this.bdata.data : null;
      for (let i = 0; i < m.length; i++) {
        const a = Math.max(0, Math.min(1, (th - m[i]) / e));
        d[i * 4 + 3] = a * 255;
        if (bd) bd[i * 4 + 3] = Math.min(1, a * (1 - a) * 4) * 255;
      }
      this.mctx.putImageData(this.mdata, 0, 0);
      art(ctx, this.img, nw, nh);
      ctx.globalCompositeOperation = "destination-in"; art(ctx, this.mask, MW, MH);
      if (this.wet) {   // pigment pooling at the wet front: a darker edge that travels with the paint
        this.bctx.putImageData(this.bdata, 0, 0);
        const t = this.tmp.getContext("2d");
        t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, W, H);
        art(t, this.img, nw, nh); t.globalCompositeOperation = "destination-in"; art(t, this.band, MW, MH);
        ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = this.wet; ctx.drawImage(this.tmp, 0, 0, W, H); ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = "source-over";
    }
  }

  // stacked like the drawing, back to front
  const R = {
    sky: new Reveal("sky", .14, .45), ribbon: new Reveal("ribbon", .06, 0),
    buildings: new Reveal("buildings", .12, .5), water: new Reveal("water", .15, 0),
    bushes: new Reveal("bushes", .2, 0), lines: new Reveal("lines", .05, 0)
  };
  const labels = LABELS.map(([name, x, y, w, h]) => {
    const im = document.createElement("img"); im.className = "intro__label"; im.alt = ""; im.src = DIR + "label-" + name + ".webp";
    Object.assign(im.style, { left: x + "%", top: y + "%", width: w + "%", height: h + "%" });
    intro.appendChild(im); return im;
  });
  const sparkles = document.createElement("img");
  sparkles.className = "intro__layer intro__sparkles"; sparkles.alt = ""; sparkles.src = DIR + "sparkles.webp";
  intro.appendChild(sparkles);

  const ease = { inOut: (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, out: (p) => 1 - Math.pow(1 - p, 3) };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  let raf = 0, start = 0, finished = false, flyFrom = 0, ribbonEnd = 0, arrived = false;

  // the blimp flies in from past the right edge to where it rests at the top of the page
  function blimpAt(p) {
    const off = flyFrom * (1 - p);
    blimp.style.transform = `translateX(${off.toFixed(1)}px)`;
    // the ribbon appears behind the blimp's tail (20% along it)
    const s = stage.getBoundingClientRect(), b = blimp.getBoundingClientRect();
    const tail = (b.left + b.width * .2 - s.left) / s.width;
    const t = clamp01(((1 - tail) + R.ribbon.edge / 2) / (1 + R.ribbon.edge));
    if (p >= 1) ribbonEnd = t;
    R.ribbon.set(t);
  }

  const TRACKS = [
    [0,    1.3, ease.inOut, (p) => R.lines.set(p)],
    [0.9,  1.3, ease.inOut, (p) => { if (p > 0) root.classList.add("intro-sky"); R.sky.set(p); }],
    [1.5,  0.9, ease.inOut, (p) => R.water.set(p)],
    [1.6,  1.2, ease.inOut, (p) => R.buildings.set(p)],
    [2.2,  0.7, ease.inOut, (p) => R.bushes.set(p)],
    [2.3,  1.6, ease.out,   (p) => { if (!arrived) { blimpAt(p); arrived = p >= 1; } }],
    [3.9,  0.6, ease.out,   (p) => { if (p > 0) R.ribbon.set(ribbonEnd + (1 - ribbonEnd) * p); }]
  ];
  const LABEL_AT = 3.0, LABEL_GAP = .12, SPARKLES_AT = 3.9, DONE_AT = 4.6;

  function frame(now) {
    const el = (now - start) / 1000;
    for (const [at, dur, ez, fn] of TRACKS) if (el >= at) fn(ez(clamp01((el - at) / dur)));
    labels.forEach((l, i) => { if (el >= LABEL_AT + i * LABEL_GAP && !l.classList.contains("is-in")) l.classList.add("is-in"); });
    if (el >= SPARKLES_AT) sparkles.classList.add("is-in");
    if (el >= DONE_AT) finish(); else raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (finished) return; finished = true;
    cancelAnimationFrame(raf);
    stopListening();
    blimp.style.transform = "";
    end();                                  // the finished drawing is shown underneath
    intro.classList.add("is-done");         // and the paper fades away
    setTimeout(() => intro.remove(), 900);
  }

  // skip on any interaction
  const SKIP = ["pointerdown", "keydown", "wheel", "touchstart"];
  const onScroll = () => { if (window.scrollY > 10) finish(); };
  function stopListening() { SKIP.forEach((t) => window.removeEventListener(t, finish)); window.removeEventListener("scroll", onScroll); }
  SKIP.forEach((t) => window.addEventListener(t, finish, { passive: true }));
  window.addEventListener("scroll", onScroll, { passive: true });

  // wait for the layers (but never long), then start
  const imgs = [...Object.values(R).map((r) => r.img), sparkles, ...labels];
  const ready = Promise.all(imgs.map((im) => im.decode ? im.decode().catch(() => {}) : Promise.resolve()));
  const tooSlow = new Promise((res) => setTimeout(() => res("slow"), 3000));
  Promise.race([ready, tooSlow]).then((r) => {
    if (finished) return;
    if (r === "slow") { finish(); return; }
    blimp.style.transform = "none";
    const b = blimp.getBoundingClientRect();
    flyFrom = Math.max(0, window.innerWidth - b.left + 24);
    blimpAt(0);
    start = performance.now();
    raf = requestAnimationFrame(frame);
  });
  window.addEventListener("resize", () => { if (!finished) Object.values(R).forEach((r) => r.draw()); });
})();

// ---------- Flowing tag (the hanging Apply pennant waves like cloth) ----------
// The pennant is redrawn on a canvas: the paper and the words are painted
// once, then each frame is cut into thin vertical strips that ripple up and
// down. The ripple is zero at the string and grows toward the tail, travels
// along the cloth, and the slopes catch light / shade like folds. Hovering
// calms it (smaller, slower ripples) so it's easy to click. Reduced motion:
// a gentle, still bend.
(() => {
  const tag = document.querySelector(".blimp-tag");
  const card = tag && tag.querySelector(".blimp-tag__card");
  const text = card && card.querySelector(".blimp-tag__text");
  if (!card || !text) return;
  const root = document.documentElement;
  const PAPER = "assets/apply-tag-pennant.webp";
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "blimp-tag__flow";
  canvas.setAttribute("aria-hidden", "true");
  card.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const src = document.createElement("canvas");
  const sctx = src.getContext("2d");
  const imgs = {};
  let ready = false, W = 0, H = 0, PAD = 0, dpr = 1, raf = 0, flutter = 0, flutterTo = 0, phase = 1.9, prevT = 0;

  const shown = () => true;   // it rides with the blimp, intro included
  const loadImg = (url) => imgs[url] || (imgs[url] = new Promise((res) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url;
  }));

  async function build() {
    const img = await loadImg(PAPER);
    if (!img) { tag.classList.remove("is-flowing"); return false; }
    // the normal text is only made invisible (opacity) while flowing, so its
    // real color, font and spacing can be read here at any time
    const cs = getComputedStyle(text);
    W = card.offsetWidth; H = card.offsetHeight;
    if (!W || !H) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    PAD = Math.round(H * .2);
    const box = { x: text.offsetLeft, y: text.offsetTop, w: text.offsetWidth, h: text.offsetHeight };
    const rot = (parseFloat(cs.rotate) || 0) * Math.PI / 180;
    const fontPx = parseFloat(cs.fontSize);
    const ls = parseFloat(cs.letterSpacing) || 0;
    let words = text.textContent.trim();
    if (cs.textTransform === "uppercase") words = words.toUpperCase();
    const color = cs.color;

    src.width = Math.round(W * dpr); src.height = Math.round(H * dpr);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, W, H);
    sctx.drawImage(img, 0, 0, W, H);
    sctx.save();
    sctx.translate(box.x + box.w / 2, box.y + box.h / 2);
    sctx.rotate(rot);
    sctx.font = `${cs.fontWeight} ${fontPx}px ${cs.fontFamily}`;
    sctx.textBaseline = "middle";
    sctx.fillStyle = color;
    sctx.globalCompositeOperation = "multiply";   // printed into the paper
    const chars = [...words];
    const widths = chars.map((c) => sctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + ls * (chars.length - 1);
    let x = -total / 2;
    chars.forEach((c, i) => { sctx.fillText(c, x, 0); x += widths[i] + ls; });
    sctx.restore();

    canvas.width = Math.round(W * dpr); canvas.height = Math.round((H + PAD * 2) * dpr);
    canvas.style.top = -PAD + "px"; canvas.style.height = H + PAD * 2 + "px";
    tag.classList.add("is-flowing");
    return true;
  }

  function draw(time) {
    // the wave's position advances by speed x elapsed time, so changing the
    // speed (on hover) never makes the cloth jump through its wave
    const dt = prevT ? Math.min(.1, (time - prevT) / 1000) : 0; prevT = time;
    flutter += (flutterTo - flutter) * .06;
    const Wp = canvas.width, Hp = src.height, pad = PAD * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, Wp, canvas.height);
    const amp = H * (.095 - .045 * flutter) * dpr;    // hover: about half the ripple
    const speed = 2.1 - .8 * flutter;                    // and a bit slower
    phase += dt * speed;
    const step = Math.max(2, Math.round(2 * dpr));
    const wave = (u) => {
      const grow = Math.pow(u, .85);                       // still at the string, freest at the tail
      return grow * (Math.sin(u * 6.6 - phase) + .35 * Math.sin(u * 12.5 - phase * 1.7 + 1.3));
    };
    for (let x = 0; x < Wp; x += step) {
      const u = (x + step / 2) / Wp;
      const dy = amp * wave(u);
      ctx.drawImage(src, x, 0, step, Hp, x, pad + dy, step, Hp);
      // light on the folds facing up, shade on the ones turning away
      const slope = (wave(Math.min(1, u + .01)) - wave(u)) * 100;
      // soft and warm, like watercolor shading rather than a 3D render
      const a = Math.min(.08, Math.abs(slope) * .02);
      if (a > .004) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = slope < 0 ? `rgba(255,250,240,${a})` : `rgba(110,85,60,${a * .8})`;
        ctx.fillRect(x, 0, step, canvas.height);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  }

  let last = 0;
  function loop(time) {
    raf = 0;
    if (!tag.classList.contains("is-flowing") || !shown() || document.hidden) return;
    // 30 frames a second is plenty for slow cloth, and half the work
    if (still.matches || time - last >= 32) { last = time; draw(still.matches ? 900 : time); }
    if (!still.matches && window.scrollY < innerHeight * 2.5) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && ready) raf = requestAnimationFrame(loop); };
  let key = "";
  async function rebuild() {
    if (!shown()) return;
    // only redraw the cloth when something it shows actually changed
    const k = [card.offsetWidth, card.offsetHeight, window.devicePixelRatio].join("|");
    if (k === key && tag.classList.contains("is-flowing")) { kick(); return; }
    if (await build()) { key = k; ready = true; kick(); }
  }

  tag.addEventListener("pointerenter", () => { flutterTo = 1; });
  tag.addEventListener("pointerleave", () => { flutterTo = 0; });
  tag.addEventListener("focus", () => { flutterTo = 1; });
  tag.addEventListener("blur", () => { flutterTo = 0; });
  new MutationObserver(rebuild).observe(root, { attributes: true, attributeFilter: ["class"] });   // the intro ending
  window.addEventListener("resize", rebuild);
  window.addEventListener("scroll", kick, { passive: true });
  document.addEventListener("visibilitychange", kick);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(rebuild);
})();


// ---------- Depth: the drawing's layers shift with the mouse ----------
// Only with a real mouse (no phones/tablets) and never with reduced motion.
// After the page has loaded, the drawing is fetched as separate layers
// (assets/hero/depth-*); stacked they look exactly like the flat skyline, so
// they fade in unnoticed. Then each layer slides against the mouse by its own
// amount (px at the window's edge): far sky least, then the ribbon, the blimp,
// the buildings (with their hover cut-outs and links), the water most. Each
// is scaled up just enough to cover its shift, eased in so nothing jumps.
(() => {
  const stage = document.querySelector(".hero .stage");
  const box = stage && stage.querySelector(".depth");
  if (!box) return;
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  const DIR = "assets/hero/depth-";
  // [file, x px, y px, sunset layer?]
  const LAYERS = [
    ["sky-blue.jpg", 3, 1.5], ["sky-pink.jpg", 3, 1.5, true],
    ["ribbon-blue.webp", 6, 3], ["ribbon-pink.webp", 6, 3, true],
    ["city.webp", 10, 5], ["front.webp", 15, 7]
  ];
  const CITY = 10, BLIMP = [8, 4];
  const riders = [stage.querySelector(".paint"), stage.querySelector(".hotspots")].filter(Boolean);
  const FRONT = LAYERS[LAYERS.length - 1];   // the water + bushes layer
  const tints = [...stage.querySelectorAll(".water-tint")];   // ride with the water
  const blimp = stage.querySelector(".blimp");
  let els = [], tx = 0, ty = 0, x = 0, y = 0, on = 0, raf = 0, ready = false;

  function load() {
    els = LAYERS.map(([file, dx, dy, pink]) => {
      const im = new Image(); im.alt = ""; im.decoding = "async"; im.src = DIR + file;
      if (pink) im.className = "depth--pink";
      im._d = [dx, dy];
      box.appendChild(im);
      return im;
    });
    Promise.all(els.map((im) => im.decode().catch(() => { throw new Error("depth layer failed"); })))
      .then(() => { ready = true; box.classList.add("is-ready"); })
      .catch(() => { box.remove(); });
  }
  const start = () => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 2000 }) : setTimeout(load, 500));
  if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });

  function place(el, dx, dy, w, h) {
    // scale about the centre so the shift never uncovers an edge
    const s = 1 + on * Math.max((dx * 2.2) / w, (dy * 2.2) / h);
    el.style.transform = `translate(${(x * dx).toFixed(2)}px, ${(y * dy).toFixed(2)}px) scale(${s.toFixed(4)})`;
  }
  function step() {
    raf = 0;
    if (!ready || root.classList.contains("intro-on")) return;
    x += (tx * on - x) * .07; y += (ty * on - y) * .07;
    const w = stage.offsetWidth, h = stage.offsetHeight;
    for (const el of els) place(el, el._d[0], el._d[1], w, h);
    for (const el of riders) place(el, CITY, CITY / 2, w, h);
    for (const el of tints) place(el, FRONT[1], FRONT[2], w, h);
    if (blimp) { blimp.style.setProperty("--dx", (x * BLIMP[0]).toFixed(2) + "px"); blimp.style.setProperty("--dy", (y * BLIMP[1]).toFixed(2) + "px"); }
    if (on < 1) on = Math.min(1, on + .03);
    if (on < 1 || Math.abs(tx - x) > .002 || Math.abs(ty - y) > .002) raf = requestAnimationFrame(step);
  }
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || window.scrollY > innerHeight * 2.4) return;
    tx = -(e.clientX / innerWidth - .5) * 2;          // -1..1, against the mouse
    ty = -(e.clientY / innerHeight - .5) * 2;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  root.addEventListener("pointerleave", () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(step); });
})();

// ---------- Phone pan: swipe sideways across the skyline ----------
// In portrait the art is zoomed in and wider than the screen (styles.css,
// .stage in the portrait rule). Sideways drags (touch, pen or mouse) and
// sideways trackpad scrolls pan it, with a little momentum; up/down still
// scrolls the page (touch-action: pan-y). A drag never counts as a tap on a
// building. Tabbing to a building pans it into view. After the intro, one
// small nudge shows that it moves.
(() => {
  const sticky = document.querySelector(".hero__sticky");
  const stage = sticky && sticky.querySelector(".stage");
  if (!stage) return;
  const portrait = matchMedia("(max-aspect-ratio: 1/1)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let f = 0, v = 0, raf = 0, drag = null, moved = 0, touched = false;
  // px of panning: the labeled part's width (--pan-from to --pan-to) minus the screen's
  const span = () => {
    const cs = getComputedStyle(stage);
    return stage.offsetWidth * ((parseFloat(cs.getPropertyValue("--pan-to")) || 1) - (parseFloat(cs.getPropertyValue("--pan-from")) || 0)) - sticky.clientWidth;
  };
  const range = () => Math.max(1, span());
  // wide portrait screens (tablets) fit the whole labeled part: no panning, centered
  function fit() {
    const can = portrait.matches && span() > 4;
    sticky.classList.toggle("can-pan", can);
    if (!can) set(.5); else if (f === .5 && !touched) set(0);
  }
  const set = (x) => { f = Math.min(1, Math.max(0, x)); stage.style.setProperty("--pan-f", f.toFixed(4)); };

  function glide() {                        // momentum after a flick
    raf = 0;
    if (Math.abs(v) < .00005) return;
    set(f + v); v *= .93;
    if (f === 0 || f === 1) v = 0;
    raf = requestAnimationFrame(glide);
  }
  sticky.addEventListener("pointerdown", (e) => {
    if (!sticky.classList.contains("can-pan") || (e.pointerType === "mouse" && e.button !== 0)) return;
    cancelAnimationFrame(raf); raf = 0; v = 0;
    drag = { x: e.clientX, y: e.clientY, f, t: e.timeStamp, id: e.pointerId, on: false };
    moved = 0; touched = true;
  });
  sticky.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = true; stage.classList.add("is-panning");
      try { sticky.setPointerCapture(e.pointerId); } catch (err) {}
    }
    const nf = drag.f - dx / range();
    const dt = Math.max(1, e.timeStamp - drag.t);
    v = (nf - f) / dt * 16;                 // per frame
    drag.t = e.timeStamp; moved = Math.abs(dx);
    set(nf);
  });
  const end = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const was = drag.on; drag = null;
    stage.classList.remove("is-panning");
    if (was && e && e.type === "pointerup" && !still.matches) { v = Math.max(-.05, Math.min(.05, v)); raf = requestAnimationFrame(glide); }
    else v = 0;
  };
  sticky.addEventListener("pointerup", end);
  sticky.addEventListener("pointercancel", end);
  // a drag isn't a tap: swallow the click that follows it
  sticky.addEventListener("click", (e) => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
  // trackpads: sideways scrolling pans too
  sticky.addEventListener("wheel", (e) => {
    if (!sticky.classList.contains("can-pan") || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); touched = true; set(f + e.deltaX / range());
  }, { passive: false });
  // keyboard: bring a focused building into view
  stage.addEventListener("focusin", (e) => {
    if (!sticky.classList.contains("can-pan") || !e.target.matches(".hotspot")) return;
    const r = e.target.getBoundingClientRect(), w = sticky.clientWidth;
    if (r.left < 0 || r.right > w) set(f + (r.left + r.width / 2 - w / 2) / range());
  });

  // the nudge: once, after the intro, unless they've already swiped
  function nudge() {
    if (touched || still.matches || !sticky.classList.contains("can-pan") || window.scrollY > 40) return;
    const from = f, px = 46 / range(), t0 = performance.now(), T = 1400;
    (function step(now) {
      if (touched) return;
      const k = Math.min(1, (now - t0) / T);
      set(from + px * Math.sin(k * Math.PI));
      if (k < 1) requestAnimationFrame(step); else set(from);
    })(t0);
  }
  fit();
  window.addEventListener("resize", fit);
  function afterIntro() {
    if (root.classList.contains("intro-on")) { setTimeout(afterIntro, 400); return; }
    setTimeout(nudge, 900);
  }
  if (document.readyState === "complete") afterIntro(); else window.addEventListener("load", afterIntro, { once: true });
})();


// ---------- DF logo: light/dark, and the section menu ----------
// The fixed logo turns cream over dark sections (data-logo="dark" on the
// section, or a parent, under it) and stays as drawn over light ones
// (styles.css, "DF logo"). A dark section can have light stretches:
// data-logo-light=".25-.85" (fractions of its height; -narrow under 600px),
// e.g. the cave's bright crystal-lit middle, the subway's tiled wall. The button opens a small menu of the sections:
// Esc, a click outside or tabbing away closes it; arrow keys move through it.
(() => {
  const nav = document.querySelector(".df-nav");
  if (!nav) return;
  const btn = nav.querySelector(".df-logo");
  const menu = nav.querySelector(".df-menu");
  const links = [...menu.querySelectorAll("a")];

  // ----- tone: what's under the logo -----
  let ticking = false;
  function tone() {
    ticking = false;
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width * 0.3, y = r.top + r.height * 0.6;
    const under = document.elementsFromPoint(x, y).find((el) => !nav.contains(el));
    const mark = under && under.closest("[data-logo]");
    let dark = !!mark && mark.dataset.logo === "dark";
    const bands = mark && ((innerWidth < 600 && mark.dataset.logoLightNarrow) || mark.dataset.logoLight);
    if (dark && bands) {
      const m = mark.getBoundingClientRect();
      const f = (y - m.top) / m.height;
      if (bands.split(",").some((b) => { const [a, z] = b.split("-").map(Number); return f >= a && f <= z; })) dark = false;
    }
    nav.classList.toggle("is-dark", dark);
  }
  const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(tone); } };
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick);
  window.addEventListener("load", kick);
  kick();

  // ----- menu -----
  function open(focusFirst) {
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    if (focusFirst) links[0].focus();
  }
  function close(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (refocus) btn.focus();
  }
  btn.addEventListener("click", (e) => {
    if (menu.hidden) open(e.detail === 0);   // keyboard (Enter/Space): focus the first link
    else close(false);
  });
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && menu.hidden) { e.preventDefault(); open(true); }
  });
  menu.addEventListener("keydown", (e) => {
    const i = links.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); links[(i + 1) % links.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
    else if (e.key === "Home") { e.preventDefault(); links[0].focus(); }
    else if (e.key === "End") { e.preventDefault(); links[links.length - 1].focus(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) close(true); });
  document.addEventListener("pointerdown", (e) => { if (!nav.contains(e.target)) close(false); });
  nav.addEventListener("focusout", (e) => { if (!nav.contains(e.relatedTarget)) close(false); });
  // a link: smooth-scroll to its section (CSS scroll-behavior; instant with
  // reduced motion) and close the menu
  links.forEach((a) => a.addEventListener("click", () => close(false)));
})();
