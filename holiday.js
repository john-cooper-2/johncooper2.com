// holiday.js: the temporary Christmas theme's moving parts. theme.js loads it, with holiday.css,
// until early January. It strings lights along the bottom of the menu bar, lets snow fall
// behind the page content, drops the Santa hat onto the Ⅱ and turns the main page's "New" badge
// into a Merry Christmas. The lights and snow only show while the "Christmas" colour is picked
// in the theme control (holiday.css hides them otherwise), and the snow stops when it isn't,
// when the tab is hidden, in Blueprint mode, and for visitors who ask their system for less motion.
(function holiday() {
  const root = document.documentElement;
  const on = () => root.dataset.accent === 'holly' && root.dataset.blueprint !== 'on';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const COLOURS = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6'];

  function start() {
    // ---------- Lights ----------
    // The menu bar: the main site's <nav> (not the section wheel or the slide controls),
    // the Study page's, or the Recruiter view's top bar.
    const bar = document.querySelector('nav.site-nav, header.topbar, nav:not(.section-wheel):not(.controls)');
    if (bar) {
      const strand = document.createElement('div');
      strand.className = 'xmas-lights';
      strand.setAttribute('aria-hidden', 'true');
      bar.appendChild(strand);
      // The wire droops between hooks, with a bulb hanging from the bottom of each droop.
      // Redrawn when the bar changes width, so the bulbs stay evenly spaced.
      const draw = () => {
        const width = bar.clientWidth;
        const gap = width < 600 ? 40 : 54;
        const count = Math.max(2, Math.round(width / gap));
        const step = width / count;
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${width} 26`);
        svg.setAttribute('preserveAspectRatio', 'none');
        let d = 'M0 2';
        for (let i = 0; i < count; i++) d += ` Q${(i + 0.5) * step} 16 ${(i + 1) * step} 2`;
        const wire = document.createElementNS(NS, 'path');
        wire.setAttribute('class', 'wire');
        wire.setAttribute('d', d);
        svg.appendChild(wire);
        for (let i = 0; i < count; i++) {
          const x = (i + 0.5) * step;
          const tilt = i % 2 ? 12 : -12;
          const g = document.createElementNS(NS, 'g');
          g.setAttribute('transform', `translate(${x} 8.5) rotate(${tilt})`);
          const cap = document.createElementNS(NS, 'rect');
          cap.setAttribute('class', 'cap');
          cap.setAttribute('x', '-2.5'); cap.setAttribute('y', '0');
          cap.setAttribute('width', '5'); cap.setAttribute('height', '4'); cap.setAttribute('rx', '1');
          const bulb = document.createElementNS(NS, 'ellipse');
          bulb.setAttribute('class', 'bulb');
          bulb.setAttribute('cx', '0'); bulb.setAttribute('cy', '9');
          bulb.setAttribute('rx', '3.6'); bulb.setAttribute('ry', '5.6');
          bulb.style.color = COLOURS[i % COLOURS.length];
          bulb.style.animationDelay = `${-((i * 0.7) % 2.4).toFixed(2)}s`;
          g.append(cap, bulb);
          svg.appendChild(g);
        }
        strand.replaceChildren(svg);
      };
      draw();
      let last = bar.clientWidth;
      new ResizeObserver(() => { if (bar.clientWidth !== last) { last = bar.clientWidth; draw(); } }).observe(bar);
    }

    // ---------- Snow ----------
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let flakes = [];
    let frame = 0;
    let w = 0;
    let h = 0;
    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const want = Math.round(Math.min(90, (w * h) / 16000));
      while (flakes.length < want) flakes.push(flake(true));
      flakes.length = want;
    };
    const flake = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -6,
      r: 0.8 + Math.random() * 2.2,
      fall: 0.25 + Math.random() * 0.6,
      sway: Math.random() * Math.PI * 2,
      drift: 0.3 + Math.random() * 0.7,
      alpha: 0.35 + Math.random() * 0.5,
    });
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      // White on the dark theme; an icy blue on light mode's white page, a little bigger and
      // stronger so it can be seen.
      const light = root.dataset.mode === 'light';
      const shade = light ? '96, 140, 200' : '255, 255, 255';
      for (const f of flakes) {
        f.y += f.fall * (f.r / 2);
        f.sway += 0.012;
        f.x += Math.sin(f.sway) * f.drift * 0.4;
        if (f.y > h + 6) Object.assign(f, flake(false));
        if (f.x < -6) f.x = w + 6;
        if (f.x > w + 6) f.x = -6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, light ? f.r + 0.6 : f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${shade}, ${light ? Math.min(1, f.alpha + 0.3) : f.alpha})`;
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      const go = on() && !calm.matches && !document.hidden;
      if (go && !frame) { size(); frame = requestAnimationFrame(tick); }
      if (!go && frame) { cancelAnimationFrame(frame); frame = 0; ctx.clearRect(0, 0, w, h); }
    };
    window.addEventListener('resize', () => { if (frame) size(); });
    document.addEventListener('visibilitychange', run);
    calm.addEventListener('change', run);
    new MutationObserver(run).observe(root, { attributes: true, attributeFilter: ['data-accent', 'data-blueprint'] });
    run();
  }

  // ---------- The hat lands on the Ⅱ ----------
  // On the main page it lands on the big name in the header (the menu-bar logo is hidden until the
  // name shrinks into it); elsewhere on the logo. It drops once the Ⅱ can be seen and the
  // Christmas colour is on, so picking the colour later drops it then. After that it stays put.
  function hat() {
    const ii = document.querySelector('.hero h1 span') || document.querySelector('.brand span');
    if (!ii) return;
    // Any other Ⅱ (the main page's logo, which the name turns into) just wears it.
    document.querySelectorAll('.brand span, .hero h1 span').forEach((el) => { if (el !== ii) el.classList.add('hat-on'); });
    let landed = false;
    const seen = () => {
      for (let el = ii; el && el.nodeType === 1; el = el.parentElement) {
        if (parseFloat(getComputedStyle(el).opacity) < 0.5) return false;
      }
      const box = ii.getBoundingClientRect();
      if (!(box.width > 0 && box.bottom > 0 && box.top < innerHeight)) return false;
      // On phones the Merry Christmas badge can sit over the Ⅱ: wait until it has gone.
      const note = document.getElementById('new-badge');
      if (note && !note.hidden) {
        const r = note.getBoundingClientRect();
        if (r.left < box.right + 8 && r.right > box.left - 8 && r.top < box.bottom && r.bottom > box.top - box.height) return false;
      }
      return true;
    };
    const check = () => {
      if (!on()) { landed = false; ii.classList.remove('hat-land'); return; }
      if (landed || !seen()) return;
      landed = true;
      ii.classList.add('hat-land');
    };
    // Cheap enough to look twice a second; the page may still be fading the name in.
    setInterval(check, 500);
    new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ['data-accent', 'data-blueprint'] });
    check();
  }

  // ---------- The "New" badge says Merry Christmas ----------
  // The main page's badge normally points at the newest entry. Until the theme ends, it wishes
  // the visitor a Merry Christmas instead, and clicking it picks the Christmas colour and rings
  // its candy-cane swatch, so they can see where to change it back.
  function badge() {
    const box = document.getElementById('new-badge');
    const link = document.getElementById('new-badge-link');
    const text = document.getElementById('new-badge-text');
    if (!box || !link || !text) return;
    const MESSAGE = 'Merry Christmas!';
    box.classList.add('xmas');
    link.href = '#';
    link.title = 'Show the Christmas theme';
    const say = () => { if (text.textContent !== MESSAGE) text.textContent = MESSAGE; };
    say();
    // The main page's own script fills the badge in too, sometimes after this runs.
    new MutationObserver(say).observe(text, { childList: true, characterData: true, subtree: true });
    // Caught on the way down to the link, so the page's own "scroll to the newest entry" doesn't run.
    box.addEventListener('click', (event) => {
      if (!link.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      const swatch = document.querySelector('.swatches button[data-accent="holly"]');
      if (!swatch) return;
      // Without hover, the first tap on a folded colour list only opens it, so tap again if needed.
      if (!on()) swatch.click();
      if (!on()) swatch.click();
      // On phones the colours live in the pull-out tab at the bottom left: slide it out for a moment.
      const tab = document.querySelector('.light-style');
      if (tab && tab.contains(swatch)) {
        tab.classList.add('peek');
        setTimeout(() => tab.classList.remove('peek'), 3000);
      }
      swatch.classList.remove('xmas-ring');
      void swatch.offsetWidth;
      swatch.classList.add('xmas-ring');
    }, true);
  }

  const ready = () => { start(); hat(); badge(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
