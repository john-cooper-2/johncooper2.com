// holiday.js: the moving parts of the temporary holiday themes. theme.js loads it, with
// holiday.css, while a season is on and names the season in <html data-season>: "holly" for
// Christmas or "newyear" for New Year. It strings lights along the bottom of the menu bar, fills
// the sky behind the page (snow at Christmas, confetti and fireworks at New Year), drops a hat
// onto the Ⅱ (Santa's, or a party hat) and turns the main page's "New" badge into the season's
// greeting; at New Year it also lights up a small easter egg on the main page. All of it only
// shows while the season's colour is picked in the theme control (holiday.css hides it
// otherwise), and the sky stops when it isn't, when the tab is hidden, in Blueprint mode, and for
// visitors who ask their system for less motion.
(function holiday() {
  const root = document.documentElement;
  // The season the page loaded in. The New Year easter egg can switch to New Year for a while
  // (useSeason below), so season and S can change after this.
  const home = root.dataset.season;
  let season = home;
  const SEASONS = {
    holly: {
      lights: ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6'],
      greeting: 'Merry Christmas!',
      title: 'Show the Christmas theme',
    },
    newyear: {
      lights: ['#fbbf24', '#f5f5f4', '#fde68a', '#a5b4fc', '#e5e7eb'],
      greeting: 'Happy New Year!',
      title: 'Show the New Year theme',
      // Confetti and fireworks: bright on the dark theme, deeper shades on light mode's white page.
      dark: ['#fbbf24', '#fde68a', '#f5f5f4', '#a5b4fc', '#818cf8'],
      light: ['#d97706', '#b45309', '#4f46e5', '#6366f1', '#9ca3af'],
    },
  };
  let S = SEASONS[season];
  if (!S) return;
  // Each part that depends on the season adds a function here to redo itself when it changes.
  const redraws = [];
  function useSeason(id) {
    if (!SEASONS[id] || id === season) return;
    season = id;
    S = SEASONS[id];
    root.dataset.season = id;
    redraws.forEach((f) => f());
  }
  const on = () => root.dataset.accent === season && root.dataset.blueprint !== 'on';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // ---------- Lights ----------
  // The menu bar: the main site's <nav> (not the section wheel or the slide controls),
  // the Study page's, or the Recruiter view's top bar.
  function lights() {
    const bar = document.querySelector('nav.site-nav, header.topbar, nav:not(.section-wheel):not(.controls)');
    if (!bar) return;
    const strand = document.createElement('div');
    strand.className = 'hol-lights';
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
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('transform', `translate(${(i + 0.5) * step} 8.5) rotate(${i % 2 ? 12 : -12})`);
        const cap = document.createElementNS(NS, 'rect');
        cap.setAttribute('class', 'cap');
        cap.setAttribute('x', '-2.5'); cap.setAttribute('y', '0');
        cap.setAttribute('width', '5'); cap.setAttribute('height', '4'); cap.setAttribute('rx', '1');
        const bulb = document.createElementNS(NS, 'ellipse');
        bulb.setAttribute('class', 'bulb');
        bulb.setAttribute('cx', '0'); bulb.setAttribute('cy', '9');
        bulb.setAttribute('rx', '3.6'); bulb.setAttribute('ry', '5.6');
        bulb.style.color = S.lights[i % S.lights.length];
        bulb.style.animationDelay = `${-((i * 0.7) % 2.4).toFixed(2)}s`;
        g.append(cap, bulb);
        svg.appendChild(g);
      }
      strand.replaceChildren(svg);
    };
    draw();
    redraws.push(draw);  // the bulbs take the season's colours
    let last = bar.clientWidth;
    new ResizeObserver(() => { if (bar.clientWidth !== last) { last = bar.clientWidth; draw(); } }).observe(bar);
  }

  // ---------- The sky: snow, or confetti and fireworks ----------
  function sky() {
    const canvas = document.createElement('canvas');
    canvas.className = 'hol-sky';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let pieces = [];
    let sparks = [];
    let frame = 0;
    let w = 0;
    let h = 0;
    let nextBurst = 40;
    const light = () => root.dataset.mode === 'light';

    // Snowflakes drift as they fall; confetti also tumbles. Both start anywhere on screen at
    // first, then come back in from the top.
    const piece = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: 0.8 + Math.random() * 2.2,
      fall: 0.25 + Math.random() * 0.6,
      sway: Math.random() * Math.PI * 2,
      drift: 0.3 + Math.random() * 0.7,
      alpha: 0.35 + Math.random() * 0.5,
      turn: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.12,
      colour: Math.floor(Math.random() * 5),
    });
    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const want = Math.round(Math.min(season === 'newyear' ? 70 : 90, (w * h) / (season === 'newyear' ? 20000 : 16000)));
      while (pieces.length < want) pieces.push(piece(true));
      pieces.length = want;
    };
    // A firework: a ring of sparks that fly out, slow down, fall a little and fade.
    const burst = () => {
      const colours = light() ? S.light : S.dark;
      const x = w * (0.1 + Math.random() * 0.8);
      const y = h * (0.12 + Math.random() * 0.33);
      const colour = pick(colours);
      const count = 36 + Math.floor(Math.random() * 18);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 1.6 + Math.random() * 2.2;
        const life = 60 + Math.random() * 40;
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, left: life, colour: Math.random() < 0.2 ? pick(colours) : colour });
      }
    };

    const snow = () => {
      // White on the dark theme; an icy blue on light mode's white page, a little bigger and
      // stronger so it can be seen.
      const pale = light();
      const shade = pale ? '96, 140, 200' : '255, 255, 255';
      for (const f of pieces) {
        f.y += f.fall * (f.r / 2);
        f.sway += 0.012;
        f.x += Math.sin(f.sway) * f.drift * 0.4;
        if (f.y > h + 6) Object.assign(f, piece(false));
        if (f.x < -6) f.x = w + 6;
        if (f.x > w + 6) f.x = -6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, pale ? f.r + 0.6 : f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${shade}, ${pale ? Math.min(1, f.alpha + 0.3) : f.alpha})`;
        ctx.fill();
      }
    };
    const party = () => {
      const colours = light() ? S.light : S.dark;
      for (const c of pieces) {
        c.y += 0.5 + c.fall * 1.2;
        c.sway += 0.02;
        c.x += Math.sin(c.sway) * c.drift * 0.6;
        c.turn += c.spin;
        if (c.y > h + 10) Object.assign(c, piece(false));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.turn);
        ctx.scale(1, Math.cos(c.sway * 2));  // flips over as it falls
        ctx.globalAlpha = Math.min(1, c.alpha + 0.3);
        ctx.fillStyle = colours[c.colour];
        ctx.fillRect(-2.5, -4, 5, 8);
        ctx.restore();
      }
      if (--nextBurst <= 0) { burst(); nextBurst = 90 + Math.random() * 110; }
      ctx.globalCompositeOperation = light() ? 'source-over' : 'lighter';
      sparks = sparks.filter((s) => s.left > 0);
      for (const s of sparks) {
        s.vx *= 0.975; s.vy = s.vy * 0.975 + 0.035;
        s.x += s.vx; s.y += s.vy; s.left -= 1;
        ctx.globalAlpha = Math.max(0, s.left / s.life);
        ctx.fillStyle = s.colour;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      if (season === 'newyear') party(); else snow();
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      const go = on() && !calm.matches && !document.hidden;
      if (go && !frame) { size(); frame = requestAnimationFrame(tick); }
      if (!go && frame) { cancelAnimationFrame(frame); frame = 0; sparks = []; ctx.clearRect(0, 0, w, h); }
    };
    window.addEventListener('resize', () => { if (frame) size(); });
    // A new season: start a fresh sky (snow and confetti fall differently).
    redraws.push(() => { pieces = []; sparks = []; if (frame) size(); });
    document.addEventListener('visibilitychange', run);
    calm.addEventListener('change', run);
    new MutationObserver(run).observe(root, { attributes: true, attributeFilter: ['data-accent', 'data-blueprint'] });
    run();
  }

  // ---------- The hat lands on the Ⅱ ----------
  // On the main page it lands on the big name in the header (the menu-bar logo is hidden until the
  // name shrinks into it); elsewhere on the logo. It drops once the Ⅱ can be seen and the
  // season's colour is on, so picking the colour later drops it then. After that it stays put.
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
      // On phones the greeting badge can sit over the Ⅱ: wait until it has gone.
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

  // ---------- The "New" badge sends the season's greeting ----------
  // The main page's badge normally points at the newest entry. While a season is on, it sends the
  // greeting instead, and clicking it picks the season's colour and rings its swatch, so the
  // visitor can see where to change it back.
  function badge() {
    const box = document.getElementById('new-badge');
    const link = document.getElementById('new-badge-link');
    const text = document.getElementById('new-badge-text');
    if (!box || !link || !text) return;
    box.classList.add('hol');
    link.href = '#';
    const say = () => {
      link.title = S.title;
      if (text.textContent !== S.greeting) text.textContent = S.greeting;
    };
    say();
    redraws.push(say);
    // The main page's own script fills the badge in too, sometimes after this runs.
    new MutationObserver(say).observe(text, { childList: true, characterData: true, subtree: true });
    // Caught on the way down to the link, so the page's own "scroll to the newest entry" doesn't run.
    box.addEventListener('click', (event) => {
      if (!link.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      const swatch = document.querySelector(`.swatches button[data-accent="${season}"]`);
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
      swatch.classList.remove('hol-ring');
      void swatch.offsetWidth;
      swatch.classList.add('hol-ring');
    }, true);
  }

  // ---------- New Year easter egg ----------
  // One phrase on the main page (.ny-egg) is an on/off switch for the whole New Year theme. While
  // it's off, a small gold glint runs across it every few seconds (holiday.css), so it can be found
  // without hovering. A tap, click, Enter or Space switches the page to New Year (gold colours,
  // confetti and fireworks, the party hat), lights the phrase, pops a little confetti and shows its
  // bubble for a few seconds; the next one puts back the colour and season from before. Nothing is
  // saved, so a reload starts plain. Picking another colour in the theme control while it's on
  // also switches it off. The phrase is lit whenever New Year's colour is on, so during New Year
  // itself it starts lit, and a tap switches to the default colour.
  function egg() {
    const egg = document.querySelector('.ny-egg');
    if (!egg) return;
    const BUBBLE = 'The best resolution I ever kept.';
    const FALLBACK = 'blue';  // the colour to switch to if the page started on New Year (theme.js's default)
    egg.classList.add('ny-toggle');
    egg.tabIndex = 0;
    egg.setAttribute('role', 'button');
    egg.title = 'Toggle the New Year theme';
    let before = null;  // { accent, season } to go back to, while the phrase has switched New Year on
    const lit = () => root.dataset.accent === 'newyear';
    const paint = () => {
      const show = lit();
      egg.classList.toggle('ny-lit', show);
      egg.setAttribute('aria-pressed', String(show));
      if (show) {
        egg.dataset.calloutHover = BUBBLE;
        egg.dataset.calloutSide = 'top';
      } else {
        delete egg.dataset.calloutHover;
        delete egg.dataset.calloutSide;
        if (window.callout) window.callout.hide(egg);
      }
      carry(show && home !== 'newyear');
    };
    // The phrase's New Year isn't saved, so on its own the Recruiter view would open in the
    // page's real season. While it's on, links to the Recruiter view ask for New Year with
    // ?season=newyear, which theme.js shows without saving (and takes off the address, so a
    // reload there goes back to the real season).
    const carry = (newYear) => {
      document.querySelectorAll('a[href^="recruiter.html"]').forEach((a) => {
        const url = new URL(a.href);
        if (newYear) url.searchParams.set('season', 'newyear');
        else url.searchParams.delete('season');
        a.setAttribute('href', 'recruiter.html' + url.search + url.hash);
      });
    };
    // Sets the colour without saving it, and keeps the theme control's swatches in step.
    const colour = (id) => {
      root.dataset.accent = id;
      document.querySelectorAll('.theme-control .swatches button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.accent === id)));
    };
    const pop = () => {
      if (calm.matches || !egg.animate) return;
      const colours = ['#fbbf24', '#fde68a', '#f59e0b', '#a5b4fc', '#818cf8', '#e5e7eb'];
      for (let i = 0; i < 16; i++) {
        const bit = document.createElement('span');
        bit.className = 'ny-pop';
        bit.setAttribute('aria-hidden', 'true');
        bit.style.background = pick(colours);
        egg.appendChild(bit);
        const angle = Math.random() * Math.PI * 2;
        const far = 30 + Math.random() * 40;
        const x = Math.cos(angle) * far;
        const y = Math.sin(angle) * far * 0.7 - 10;
        bit.animate([
          { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
          { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${Math.random() * 540 - 270}deg)`, opacity: 1, offset: 0.6 },
          { transform: `translate(calc(-50% + ${x * 1.1}px), calc(-50% + ${y + 26}px)) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 },
        ], { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }).onfinish = () => bit.remove();
      }
    };
    // Show the bubble now for 4 seconds, without needing the pointer over the phrase (callout.js).
    // While it's lit, hovering it shows the bubble again.
    const bubble = () => { if (window.callout) window.callout.show(egg, BUBBLE, 4000); };
    const flip = () => {
      if (!lit()) {
        before = { accent: root.dataset.accent, season };
        useSeason('newyear');
        colour('newyear');
        paint();
        pop();
        bubble();
      } else {
        const back = before || { accent: FALLBACK, season: home };
        before = null;
        useSeason(back.season);
        colour(back.accent === 'newyear' ? FALLBACK : back.accent);
        paint();
      }
    };
    egg.addEventListener('click', flip);
    egg.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); flip(); }
    });
    // Another colour picked in the theme control while the phrase has New Year on: go back to
    // the page's own season, keeping the colour that was picked.
    new MutationObserver(() => {
      if (before && !lit()) { useSeason(before.season); before = null; }
      paint();
    }).observe(root, { attributes: true, attributeFilter: ['data-accent'] });
    paint();
  }

  const ready = () => { lights(); sky(); hat(); badge(); egg(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
