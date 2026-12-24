// holiday.js: the temporary Christmas theme's moving parts. theme.js loads it, with holiday.css,
// until early January. It strings lights along the bottom of the menu bar and lets snow fall
// behind the page content. Both only show while the "Christmas" colour is picked in the theme
// control (holiday.css hides them otherwise), and the snow stops when it isn't, when the tab is
// hidden, in Blueprint mode, and for visitors who ask their system for less motion.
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
      // White on the dark theme; a cool grey on light mode's white page, so it can be seen.
      const shade = root.dataset.mode === 'light' ? '148, 163, 184' : '255, 255, 255';
      for (const f of flakes) {
        f.y += f.fall * (f.r / 2);
        f.sway += 0.012;
        f.x += Math.sin(f.sway) * f.drift * 0.4;
        if (f.y > h + 6) Object.assign(f, flake(false));
        if (f.x < -6) f.x = w + 6;
        if (f.x > w + 6) f.x = -6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${shade}, ${f.alpha})`;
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
