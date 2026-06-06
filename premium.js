/* ============================================================
   BLACK & GREY HR — PREMIUM INTERACTIONS
   Magnetic buttons, hero spotlight + drawn arc, scroll progress,
   card tilt, metric count-up, custom cursor. Progressive
   enhancement only — site is fully usable without it.
   Load AFTER app.js (defer).
   ============================================================ */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const raf = window.requestAnimationFrame;

  /* ---------- 0. FILM GRAIN OVERLAY ---------- */
  (function grain() {
    if (reduce) return;
    const g = document.createElement('div');
    g.className = 'grain';
    g.setAttribute('aria-hidden', 'true');
    document.body.appendChild(g);
  })();

  /* ---------- 1. SCROLL PROGRESS BAR ---------- */
  (function scrollProgress() {
    if (reduce) return;
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.appendChild(bar);
    let ticking = false;
    function update() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? h.scrollTop / max : 0;
      bar.style.transform = `scaleX(${p})`;
      ticking = false;
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { raf(update); ticking = true; }
    }, { passive: true });
    update();
  })();

  /* ---------- 2. MAGNETIC BUTTONS ---------- */
  (function magnetic() {
    if (reduce || !fine) return;
    const targets = document.querySelectorAll('.btn-primary, .btn-lg, [data-magnetic]');
    targets.forEach(el => {
      el.setAttribute('data-magnetic', '');
      const strength = 0.32;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.setProperty('--tx', (x * strength).toFixed(1) + 'px');
        el.style.setProperty('--ty', (y * strength).toFixed(1) + 'px');
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
      });
    });
  })();

  /* ---------- 3. HERO SPOTLIGHT + DRAWN ARC + KINETIC HEADLINE ---------- */
  (function hero() {
    const hero = document.querySelector('.hero[data-hero]');
    if (!hero) return;

    // spotlight follows pointer (desktop)
    if (fine && !reduce) {
      requestAnimationFrame(() => hero.classList.add('spot-ready'));
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--spot-x', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        hero.style.setProperty('--spot-y', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    } else {
      hero.classList.add('spot-ready');
    }

    // draw the amber ring on load
    const amber = hero.querySelector('.halo-ring .ring-amber');
    if (amber && !reduce) {
      try {
        const len = amber.getTotalLength();
        amber.style.strokeDasharray = len;
        amber.style.strokeDashoffset = len;
        amber.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.16,1,.3,1) .15s';
        requestAnimationFrame(() => requestAnimationFrame(() => {
          amber.style.strokeDashoffset = '0';
        }));
      } catch (e) { amber.style.strokeDashoffset = '0'; }
    } else if (amber) {
      amber.style.strokeDasharray = 'none';
      amber.style.strokeDashoffset = '0';
    }

    // rotating glint sweep
    const glint = hero.querySelector('.halo-ring .ring-glint');
    if (glint && !reduce) {
      try {
        const len = glint.getTotalLength();
        let off = 0;
        const tick = () => { off = (off - 1.6) % len; glint.style.strokeDashoffset = off; raf(tick); };
        // start after the draw completes
        setTimeout(() => raf(tick), 1700);
      } catch (e) {}
    }
  })();

  /* ---------- 4. CARD TILT (feature + case cards) ---------- */
  (function tilt() {
    if (reduce || !fine) return;
    const cards = document.querySelectorAll('.feature-card, .case-card');
    cards.forEach(card => {
      card.setAttribute('data-tilt', '');
      const MAX = 5;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((px - 0.5) * MAX).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - py) * MAX).toFixed(2) + 'deg');
        card.style.setProperty('--ty', '-7px');
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ty', '0px');
      });
    });
  })();

  /* ---------- 5. ROUTE TILE POINTER GLOW ---------- */
  (function routeGlow() {
    if (!fine) return;
    document.querySelectorAll('.route').forEach(r => {
      r.addEventListener('pointermove', (e) => {
        const b = r.getBoundingClientRect();
        r.style.setProperty('--mx', (e.clientX - b.left) + 'px');
        r.style.setProperty('--my', (e.clientY - b.top) + 'px');
      });
    });
  })();

  /* ---------- 6. METRIC COUNT-UP ---------- */
  (function counters() {
    if (reduce) return;
    const nums = document.querySelectorAll('.metric .num');
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        animate(en.target);
      });
    }, { threshold: 0.6 });
    nums.forEach(n => io.observe(n));

    function animate(el) {
      // preserve the exact source markup so the final frame restores it
      // verbatim — never alters DEMO numbers or their amber "+" suffix.
      const original = el.innerHTML;
      const suffixEl = el.querySelector('.amber-word');
      const suffix = suffixEl ? suffixEl.outerHTML : '';
      const target = parseInt(el.textContent.replace(/\D/g, ''), 10);
      if (!target || target > 100000) return;
      const dur = 1100, t0 = performance.now();
      function step(now) {
        const p = Math.min((now - t0) / dur, 1);
        if (p >= 1) { el.innerHTML = original; return; }   // restore source exactly
        const eased = 1 - Math.pow(1 - p, 3);
        el.innerHTML = Math.round(target * eased) + suffix;
        raf(step);
      }
      raf(step);
    }
  })();

  /* ---------- 7. CUSTOM CURSOR ---------- */
  (function cursor() {
    if (reduce || !fine) return;
    document.body.classList.add('cursor-on');
    const dot = document.createElement('div'); dot.className = 'cursor-dot';
    const ring = document.createElement('div'); ring.className = 'cursor-ring';
    dot.style.opacity = ring.style.opacity = '0';
    document.body.append(dot, ring);

    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, shown = false;
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
      if (!shown) { shown = true; dot.style.opacity = '1'; ring.style.opacity = '1'; }
    }, { passive: true });

    (function follow() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      raf(follow);
    })();

    const hot = 'a, button, [data-magnetic], .route, input, select, textarea, [role="tab"]';
    document.addEventListener('pointerover', (e) => {
      if (e.target.closest(hot)) ring.classList.add('hot');
    });
    document.addEventListener('pointerout', (e) => {
      if (e.target.closest(hot)) ring.classList.remove('hot');
    });
    document.addEventListener('pointerdown', () => ring.classList.add('hot'));
    document.addEventListener('pointerup', () => ring.classList.remove('hot'));
  })();
})();
