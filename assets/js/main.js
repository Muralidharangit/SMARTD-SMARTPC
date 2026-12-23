/* ==========================================================================
   SMART-D / SMART PC landing page — small vanilla JS, no libraries.
   ========================================================================== */

/* ---------- Contact settings: edit these values only ---------- */
const CONFIG = {
  DOMAIN: 'https://example.com',
  WHATSAPP: '264813278786', // country code + number, digits only
  EMAIL: '',
  PHONE: '',
  LOGO: '' // file path, or empty for the text wordmark
};

(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- 1. Contact wiring from CONFIG ---------- */
  const digits = (v) => String(v || '').replace(/\D/g, '');
  const wa = digits(CONFIG.WHATSAPP);
  const waMsg = encodeURIComponent('Hello, I would like a demo of the SMART-D / SMART PC self-service betting terminals.');
  const waUrl = wa ? `https://wa.me/${wa}?text=${waMsg}` : '';
  const mailUrl = CONFIG.EMAIL ? `mailto:${CONFIG.EMAIL}?subject=${encodeURIComponent('Demo request: SMART-D / SMART PC terminals')}` : '';
  const telUrl = CONFIG.PHONE ? `tel:${CONFIG.PHONE.replace(/[^\d+]/g, '')}` : '';

  // Format a Namibian-style number for display: +264 81 327 8786
  const prettyWa = (d) => {
    const m = d.match(/^(264)(\d{2})(\d{3})(\d{3,4})$/);
    return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${d}`;
  };

  // Demo-section button: WhatsApp → email → phone
  const demoBtn = $('#demoContact');
  if (demoBtn) {
    const target = waUrl || mailUrl || telUrl;
    if (target) {
      demoBtn.href = target;
      if (target.startsWith('http')) { demoBtn.target = '_blank'; demoBtn.rel = 'noopener'; }
      else { demoBtn.removeAttribute('target'); }
    } else {
      demoBtn.href = '#demo';
      demoBtn.removeAttribute('target');
      console.warn('[CONFIG] No WHATSAPP, EMAIL or PHONE set: the demo button has no contact target.');
    }
  }

  // Floating WhatsApp button
  const waFloat = $('#waFloat');
  if (waFloat) { if (waUrl) waFloat.href = waUrl; else waFloat.hidden = true; }
  $$('[data-wa]').forEach((a) => { if (waUrl) a.href = waUrl; else a.hidden = true; });

  // Footer contact list
  const setContact = (key, href, text) => {
    const li = $(`[data-contact="${key}"]`);
    if (!li) return;
    if (!href) { li.hidden = true; return; }
    li.hidden = false;
    const a = $('a', li);
    a.href = href;
    $('[data-contact-text]', li).textContent = text;
  };
  setContact('whatsapp', waUrl, wa ? prettyWa(wa) : '');
  setContact('email', mailUrl, CONFIG.EMAIL);
  setContact('phone', telUrl, CONFIG.PHONE);

  // Optional image logo (text stays available to screen readers)
  if (CONFIG.LOGO) {
    $$('.brand').forEach((b) => {
      const img = new Image();
      img.src = CONFIG.LOGO; img.alt = ''; img.className = 'brand-logo';
      const mark = $('.brand-mark', b); if (mark) mark.replaceWith(img); else b.prepend(img);
      const t = $('.brand-text', b); if (t) t.classList.add('visually-hidden');
    });
  }

  /* ---------- 2. Header: blur after 40px ---------- */
  const header = $('#siteHeader');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- 3. Inertia smooth scroll (wheel + in-page links) ----------
     The page eases toward a target position with a constant lerp factor, so
     wheel steps and anchor jumps glide instead of snapping. Touch devices keep
     their native momentum; reduced-motion users get instant jumps. */
  const scroller = (() => {
    const root = document.documentElement;
    const maxY = () => root.scrollHeight - window.innerHeight;
    const clamp = (v) => Math.min(Math.max(v, 0), maxY());
    let current = window.scrollY, target = current, raf = 0;

    const tick = () => {
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.5) { current = target; raf = 0; }
      window.scrollTo(0, current);
      if (raf) raf = requestAnimationFrame(tick);
    };
    const to = (y) => {
      target = clamp(y);
      if (reduceMotion) { current = target; window.scrollTo(0, target); return; }
      if (!raf) { current = window.scrollY; raf = requestAnimationFrame(tick); }
    };
    // Keep in step with scrolling we did not start (keyboard, scrollbar, touch)
    window.addEventListener('scroll', () => { if (!raf) current = target = window.scrollY; }, { passive: true });

    if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.defaultPrevented || document.querySelector('.offcanvas.show')) return;
        e.preventDefault();
        const step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
        to((raf ? target : window.scrollY) + step);
      }, { passive: false });
    }
    return { to };
  })();

  const headerOffset = () => header.offsetHeight + 8;
  const menu = $('#mainMenu');
  $$('a[href^="#"]:not(.skip-link)').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (window.bootstrap && menu && menu.classList.contains('show')) window.bootstrap.Offcanvas.getOrCreateInstance(menu).hide();
    scroller.to(id === '#top' ? 0 : el.getBoundingClientRect().top + window.scrollY - headerOffset());
    history.pushState(null, '', id);
    // Move keyboard focus to the destination without a second jump
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }));

  /* ---------- 4. Active section: nav underline + rail ---------- */
  const navLinks = $$('.navbar-nav .nav-link');
  const railLinks = $$('.section-rail a');
  const tracked = ['top', 'why', 'how', 'operators', 'demo', 'faq'].map((id) => document.getElementById(id)).filter(Boolean);
  const railMap = { top: 'top', why: 'why', how: 'how', operators: 'operators', demo: 'operators', faq: 'operators' };
  const setActive = (id) => {
    navLinks.forEach((l) => {
      const on = l.getAttribute('href') === `#${id}`;
      l.classList.toggle('active', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    railLinks.forEach((l) => l.classList.toggle('is-active', l.dataset.rail === railMap[id]));
  };
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    tracked.forEach((s) => so.observe(s));
  }
  setActive('top');

  /* ---------- 5. Scroll reveals (varied styles defined in CSS) ---------- */
  $$('[data-reveal="card"]').forEach((el, i) => el.style.setProperty('--i', i % 3));
  $$('[data-reveal="up"]').forEach((el) => Array.from(el.children).forEach((c, i) => c.style.setProperty('--k', i)));
  const revealTargets = [...$$('[data-reveal]'), $('.operators')].filter(Boolean);
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  } else {
    const ro = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target._revealEl || e.target;
        el.classList.add('is-in'); obs.unobserve(e.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    // Clipped elements report no intersection, so watch their parent instead
    revealTargets.forEach((el) => {
      const watch = el.dataset.reveal === 'clip' || el.dataset.reveal === 'banner' ? el.parentElement : el;
      watch._revealEl = el; ro.observe(watch);
    });
  }

  /* ---------- 6. How it works: line draws with scroll ---------- */
  const stepsWrap = $('#steps');
  if (stepsWrap) {
    const steps = $$('.step', stepsWrap);
    const desktop = window.matchMedia('(min-width: 992px)');
    const lightSteps = (p) => {
      steps.forEach((s, i) => {
        const at = desktop.matches ? i / (steps.length - 1 || 1) : i / steps.length;
        s.classList.toggle('is-lit', p >= at - 0.02);
      });
    };
    if (reduceMotion || !('IntersectionObserver' in window)) {
      stepsWrap.style.setProperty('--p', 1); lightSteps(1);
    } else {
      let ticking = false, visible = false, maxP = 0;
      const update = () => {
        ticking = false;
        const r = stepsWrap.getBoundingClientRect();
        const vh = window.innerHeight;
        // 0 when the list's top hits 85% of the viewport, 1 when its bottom passes 60%
        const start = vh * 0.85, end = vh * 0.6;
        const total = (r.height + start - end) || 1;
        // progress only grows, so the line never "un-draws" when scrolling back up
        maxP = Math.max(maxP, Math.min(1, Math.max(0, (start - r.top) / total * (desktop.matches ? 1.6 : 1.15))));
        const p = maxP;
        stepsWrap.style.setProperty('--p', p.toFixed(3));
        lightSteps(p);
      };
      const req = () => { if (visible && !ticking) { ticking = true; requestAnimationFrame(update); } };
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) req(); }).observe(stepsWrap);
      window.addEventListener('scroll', req, { passive: true });
      window.addEventListener('resize', req);
    }
  }

  /* ---------- 7. Hero: pointer parallax ---------- */
  const heroVisual = $('#heroVisual');
  const hero = $('.hero');
  if (heroVisual && hero && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      heroVisual.style.setProperty('--px', `${(x * -14).toFixed(1)}px`);
      heroVisual.style.setProperty('--py', `${(y * -10).toFixed(1)}px`);
    });
    hero.addEventListener('pointerleave', () => {
      heroVisual.style.setProperty('--px', '0px');
      heroVisual.style.setProperty('--py', '0px');
    });
  }

  /* ---------- 8. Hero: light ember canvas (≤40 particles, paused off-screen) ---------- */
  const canvas = $('#embers');
  if (canvas && !reduceMotion && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const COUNT = window.innerWidth < 768 ? 22 : 40;
    let w = 0, h = 0, dpr = 1, running = false, raf = 0, parts = [];
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (anywhere) => ({
      x: w * (0.35 + Math.random() * 0.65),
      y: anywhere ? Math.random() * h : h + 10,
      r: 0.6 + Math.random() * 1.8,
      vy: 0.25 + Math.random() * 0.7,
      vx: (Math.random() - 0.5) * 0.3,
      a: 0.3 + Math.random() * 0.6,
      t: Math.random() * Math.PI * 2
    });
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.t += 0.02; p.y -= p.vy; p.x += p.vx + Math.sin(p.t) * 0.25;
        if (p.y < -10) Object.assign(p, spawn(false));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,179,107,${p.a})`);
        g.addColorStop(0.4, `rgba(252,111,22,${p.a * 0.6})`);
        g.addColorStop(1, 'rgba(164,53,19,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    resize();
    parts = Array.from({ length: COUNT }, () => spawn(true));
    window.addEventListener('resize', resize);
    new IntersectionObserver((en) => (en[0].isIntersecting && !document.hidden ? start() : stop())).observe(canvas);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (canvas.getBoundingClientRect().bottom > 0) start();
    });
  }

  /* ---------- 9. Scroll progress bar ---------- */
  if (header) {
    let pending = false;
    const paint = () => {
      pending = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      header.style.setProperty('--sp', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    };
    window.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }

  /* ---------- 10. Pointer effects: card spotlight + tilt, magnetic buttons ---------- */
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    $$('.bento-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        card.style.setProperty('--ry', `${((x - 0.5) * 5).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${((0.5 - y) * 5).toFixed(2)}deg`);
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
    $$('.btn-primary-pill, .btn-wa-pill').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--tx', `${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px`);
        btn.style.setProperty('--ty', `${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px`);
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--tx', '0px'); btn.style.setProperty('--ty', '0px'); });
    });
  }
})();
