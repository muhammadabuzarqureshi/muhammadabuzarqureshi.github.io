(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();

  /* ---- theme + menu ---- */
  let onTheme = [];
  $('#theme').addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    window.paintTheme(light);
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
    onTheme.forEach(f => f());
  });
  const top = $('.top'), burger = $('.burger'), askBtn = $('#ask'), panel = $('#panel');
  let show = () => {};
  // While the menu is open, the page behind it can't be reached by keyboard or screen reader.
  const menu = open => {
    if (open === top.classList.contains('open')) return;
    if (open && panel && !panel.hidden) show(false);
    top.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    document.body.style.overflow = open ? 'hidden' : '';
    $$('main, footer').forEach(e => { e.inert = open; });
    if (open) $('#nav a').focus();
  };
  burger.addEventListener('click', () => menu(!top.classList.contains('open')));
  matchMedia('(min-width:1001px)').addEventListener('change', e => e.matches && menu(false));

  /* ---- canvas: moves for a few seconds when it comes into view or is touched, then rests ---- */
  function animate(canvas, draw, span) {
    let seen = false, raf = 0, until = 0, last = 0, size = { w: 0, h: 0 };
    const ctx = canvas.getContext('2d');
    const fit = () => {
      const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      const old = size; size = { w: b.width, h: b.height };
      canvas.width = b.width * d; canvas.height = b.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      if (old.w !== size.w || !old.h) draw.init && draw.init(size);
      draw(ctx, size, 0);
    };
    const tick = now => {
      const dt = Math.max(0, Math.min(50, now - last)), left = until - now; last = now;
      draw(ctx, size, dt / 16.7 * Math.max(0, Math.min(1, left / 900))); // slows down before it stops
      raf = seen && left > 0 ? requestAnimationFrame(tick) : 0;
    };
    const wake = ms => {
      if (still || !seen) return;
      until = Math.max(until, performance.now() + ms);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    new ResizeObserver(fit).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { draw.enter && draw.enter(); wake(span); } }).observe(canvas);
    onTheme.push(fit);
    return { wake, redraw: () => draw(ctx, size, 0) };
  }

  /* ---- constellation behind page headings: follows the pointer, click for a burst ---- */
  const field = $('.hero > canvas');
  if (field) {
    let pts = [], ink = '', hot = '';
    const m = { x: -999, y: -999 }, R = (a, b) => a + Math.random() * (b - a);
    const mk = (x, y, s = .25, life = Infinity) => ({ x, y, vx: R(-s, s), vy: R(-s, s), life });
    const draw = (c, { w, h }, k) => {
      c.clearRect(0, 0, w, h);
      pts = pts.filter(p => p.life > 0);
      for (const p of pts) {
        p.life -= k; p.x += p.vx * k; p.y += p.vy * k;
        if (p.life === Infinity) { if (p.x < 0 ? p.vx < 0 : p.x > w && p.vx > 0) p.vx *= -1; if (p.y < 0 ? p.vy < 0 : p.y > h && p.vy > 0) p.vy *= -1; } else { p.vx *= .97 ** k; p.vy *= .97 ** k; }
      }
      c.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], near = Math.hypot(a.x - m.x, a.y - m.y) < 190;
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 130) continue;
          const lit = near || a.life < 999;
          c.globalAlpha = (1 - d / 130) * (lit ? .75 : .22) * Math.min(1, a.life / 50, b.life / 50);
          c.strokeStyle = lit ? hot : ink; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        }
        c.globalAlpha = (near ? .95 : .4) * Math.min(1, a.life / 50); c.fillStyle = near ? hot : ink;
        c.beginPath(); c.arc(a.x, a.y, 1.5, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
    };
    draw.init = ({ w, h }) => { pts = Array.from({ length: Math.min(90, w * h / 13000 | 0) }, () => mk(R(0, w), R(0, h))); };
    const tint = () => { ink = css('--muted'); hot = css('--signal'); };
    tint(); onTheme.push(tint); const run = animate(field, draw, 4800);
    if (!still) {
      const at = e => { const b = field.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      field.parentElement.addEventListener('pointermove', e => { [m.x, m.y] = at(e); run.wake(1800); });
      field.parentElement.addEventListener('pointerleave', () => { m.x = m.y = -999; run.wake(1000); });
      field.parentElement.addEventListener('click', e => { const [x, y] = at(e); if (pts.length < 180) for (let i = 0; i < 18; i++) pts.push(mk(x, y, 4, R(90, 150))); run.wake(4000); });
    }
  }

  /* ---- attitude indicator banks with the pointer ---- */
  const ball = $('.ai .ball');
  if (ball && !still) addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    ball.style.transform = `rotate(${(-x * 44).toFixed(1)}deg) translateY(${(y * 22).toFixed(1)}px)`;
  }, { passive: true });

  /* ---- tech deck ---- */
  const tabs = $$('.tabs [role=tab]'), cards = $$('.deck .card');
  if (tabs.length) {
    const pick = (k, focus) => {
      tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === k); t.tabIndex = i === k ? 0 : -1; });
      cards.forEach((c, i) => { c.style.setProperty('--d', (i - k + cards.length) % cards.length); c.classList.toggle('on', i === k); });
      if (focus) tabs[k].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', e => { const s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); pick((i + s + tabs.length) % tabs.length, true); } });
    });
    pick(0);
  }

  /* ---- project videos: the picture becomes the video, one at a time, and comes back at the end ---- */
  let playing = null;
  const stop = refocus => {
    if (!playing) return;
    const { video, link } = playing; playing = null;
    video.remove(); link.hidden = false; if (refocus) link.focus({ preventScroll: true });
  };
  const play = link => {
    stop();
    const video = document.createElement('video');
    Object.assign(video, { src: link.href, controls: true, muted: true, playsInline: true, autoplay: true, tabIndex: 0 });
    video.setAttribute('aria-label', link.dataset.name + ' video, no sound');
    video.addEventListener('ended', () => { if (!document.fullscreenElement) stop(document.activeElement === video); });
    video.addEventListener('error', () => stop(true));
    link.after(video); link.hidden = true; playing = { video, link };
    video.focus({ preventScroll: true });
    video.play().catch(() => {}); // the controls are there if the browser refuses
  };
  $$('.play').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); play(a);
  }));

  /* ---- project panels: hover opens one, a click also plays its video ---- */
  const pj = $$('.pj');
  pj.forEach(p => {
    const open = () => pj.forEach(q => q.classList.toggle('on', q === p));
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !playing) open(); });
    p.addEventListener('click', e => {
      if (e.target.closest('a, video') || String(getSelection())) return;
      open(); if (!$('video', p)) play($('.play', p));
    });
  });

  /* ---- certificate fan ---- */
  const fan = $('.fan');
  if (fan) {
    const cs = $$('.cert', fan);
    const wide = matchMedia('(hover:hover) and (min-width:900px)'), mid = cs.length >> 1;
    let cur = mid;
    cs.forEach((c, i) => { c.style.setProperty('--s', i - mid); c.style.setProperty('--n', Math.abs(i - mid)); });
    const pick = i => { cur = Math.max(0, Math.min(cs.length - 1, i)); cs.forEach((c, k) => { c.classList.toggle('on', k === cur); c.style.setProperty('--z', 8 - Math.abs(k - cur)); }); };
    const centre = (i, smooth) => fan.scrollTo({ left: cs[i].offsetLeft - fan.offsetLeft + cs[i].offsetWidth / 2 - fan.clientWidth / 2, behavior: smooth && !still ? 'smooth' : 'instant' });
    const lay = () => {
      if (wide.matches) return;
      const m = fan.getBoundingClientRect().left + fan.clientWidth / 2; let best = 0, near = 9;
      cs.forEach((c, i) => {
        const b = c.getBoundingClientRect(), o = Math.max(-2, Math.min(2, (b.left + b.width / 2 - m) / (c.offsetWidth + 22)));
        c.style.setProperty('--o', o.toFixed(3)); c.style.setProperty('--a', Math.abs(o).toFixed(3));
        if (Math.abs(o) < near) { near = Math.abs(o); best = i; }
      });
      pick(best);
    };
    const go = i => { i = Math.max(0, Math.min(cs.length - 1, i)); if (wide.matches) pick(i); else centre(i, true); };
    cs.forEach((c, i) => {
      c.addEventListener('pointerenter', e => { if (wide.matches && e.pointerType === 'mouse') pick(i); });
      c.addEventListener('focusin', () => { if (wide.matches) pick(i); });
    });
    $$('.arrows button').forEach(b => b.addEventListener('click', () => go(cur + +b.dataset.d)));
    fan.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(cur + d); } });
    fan.addEventListener('scroll', () => requestAnimationFrame(lay), { passive: true });
    const reset = () => { pick(cur); if (!wide.matches) { centre(cur); lay(); } };
    addEventListener('resize', lay); wide.addEventListener('change', reset); reset();
  }

  /* ---- globe: Lahore to Budapest and the USA ---- */
  const globe = $('#globe');
  if (globe) {
    const rad = Math.PI / 180, A = [31.52, 74.36, 'Lahore'], B = [47.5, 19.04, 'Budapest'], C = [39.8, -98.6, 'USA'];
    const v = (la, lo) => [Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad), Math.cos(la * rad) * Math.cos(lo * rad)];
    let ry = 5 * rad, rx = 58 * rad, t = 0, drag = null, ink, hot, txt;
    const spin = ([x, y, z]) => { const X = x * Math.cos(ry) + z * Math.sin(ry), Z = -x * Math.sin(ry) + z * Math.cos(ry); return [X, y * Math.cos(rx) - Z * Math.sin(rx), y * Math.sin(rx) + Z * Math.cos(rx)]; };
    const a = v(A[0], A[1]);
    const route = b => { const om = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]); return k => { const p = Math.sin((1 - k) * om) / Math.sin(om), q = Math.sin(k * om) / Math.sin(om), up = 1 + Math.sin(k * Math.PI) * .14; return spin([0, 1, 2].map(i => (a[i] * p + b[i] * q) * up)); }; };
    const b = v(B[0], B[1]), us = v(C[0], C[1]), arcs = [route(b), route(us)];
    const draw = (c, { w, h }, k) => {
      c.clearRect(0, 0, w, h);
      const r = Math.min(w, h) * .44, P = ([x, y]) => [w / 2 + x * r, h / 2 - y * r];
      const path = (fn, n) => { c.beginPath(); let pen = false; for (let i = 0; i <= n; i++) { const q = fn(i / n); if (q[2] < 0) { pen = false; continue; } const [x, y] = P(q); pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } c.stroke(); };
      c.lineWidth = 1; c.strokeStyle = ink; c.globalAlpha = .32;
      for (let la = -75; la <= 75; la += 15) path(k => spin(v(la, k * 360)), 72);
      for (let lo = 0; lo < 360; lo += 15) path(k => spin(v(-90 + k * 180, lo)), 36);
      c.globalAlpha = .8; c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = hot; c.lineWidth = 2.5; arcs.forEach(f => path(f, 64));
      t = Math.min(1, t + .0042 * k);
      for (const f of arcs) { const pl = f(still ? .5 : t); if (pl[2] < 0) continue; const [x, y] = P(pl); c.fillStyle = txt; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      for (const [p, n, dx, al] of [[a, A[2], 14, 'left'], [b, B[2], -14, 'right'], [us, C[2], -14, 'right']]) {
        const q = spin(p); if (q[2] < 0) continue; const [x, y] = P(q);
        c.fillStyle = hot; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
        c.fillStyle = txt; c.font = '700 17px Archivo, Arial'; c.textAlign = al;
        if (x + dx + c.measureText(n).width > w && al === 'left') { c.textAlign = 'right'; c.fillText(n, w - 2, y + 28); } else c.fillText(n, x + dx, y + 6);
      }
    };
    const tint = () => { ink = css('--muted'); hot = css('--signal'); txt = css('--text'); };
    draw.enter = () => { t = 0; };
    tint(); onTheme.push(tint); const run = animate(globe, draw, 4900);
    globe.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; globe.setPointerCapture(e.pointerId); });
    globe.addEventListener('pointermove', e => { if (!drag) return; ry += (e.clientX - drag[0]) * .006; rx = Math.max(-1.2, Math.min(1.2, rx + (e.clientY - drag[1]) * .006)); drag = [e.clientX, e.clientY]; run.redraw(); });
    ['pointerup', 'pointercancel'].forEach(n => globe.addEventListener(n, () => { drag = null; }));
    const tm = () => $$('[data-tz]').forEach(d => { d.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: d.dataset.tz }).format(new Date()); });
    tm(); setInterval(tm, 10000);
  }

  /* ---- footer name draws itself once ---- */
  const big = $('.big');
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { big.classList.add('seen'); o.disconnect(); } })).observe(big);

  /* ---- "Ask about me": keyword lookup over the facts on this site ---- */
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const KB = [
    ['who|introduce|yourself|abuzar|profile|about', "I'm a software developer and IT manager in Lahore, Pakistan. I develop software remotely for Kiss Péter Pál E.V. in Hungary and manage IT at Siddiqia Rice Mills.", 'about.html', 'About'],
    ['where|located|location|live|lives|based|city|country|lahore|pakistan|timezone', "I'm based in Lahore, Pakistan, and work remotely with Hungary and the USA.", 'about.html', 'About'],
    ['hungary|hungarian|kiss|peter|law|legal|remote|remotely', 'Since July 2026 I have worked remotely for Kiss Péter Pál E.V.: software architecture, backend logic, API integration, and AI work related to Hungarian law.', 'experience.html', 'Experience'],
    ['usa|us|america|american|states', 'Besides my work for a Hungarian company, I also work remotely with the USA from Lahore.', 'about.html', 'About'],
    ['siddiqia|rice|mill|mills|erp|microsoft|365|workspace|server|servers|network|networks|admin|it', 'As IT Manager at Siddiqia Rice Mills I look after the ERP and databases, networks and servers, user access, Microsoft 365, Google Workspace, user support and AI automation.', 'experience.html', 'Experience'],
    ['experience|career|job|jobs|worked|work|years|history|previous|before|iget|roles|role|employer', 'Current roles: Software Developer at Kiss Péter Pál E.V. (since Jul 2026) and IT Manager at Siddiqia Rice Mills (since Mar 2026). Before that I was Head of IT, R&D Engineer and Operations Manager at IGET Solutions, Apr 2023 to Feb 2026, and in 2018 Construction Manager at Zunair and Co.', 'experience.html', 'Experience'],
    ['certificate|certificates|certification|certifications|certified|credential|credentials|iso|27001|auditor|coursera', 'I have ' + window.FACTS.certCount + ' certificates, including ISO/IEC 27001:2022 Lead Auditor (Mastermind Assurance), Google Cybersecurity, and Machine Learning with Python (freeCodeCamp).', 'certificates.html', 'Certificates'],
    ['ceh|ethical|hacker|hacking|security|cybersecurity|pentest|penetration', 'My security training covers ISO/IEC 27001:2022 Lead Auditor, Google Cybersecurity, a Certified Ethical Hacking (v12) specialization from LearnKartS, and Ethical Hacking Essentials from EC-Council. I also built IFF-Sentinel, which tests login code for security holes.', 'certificates.html', 'Certificates'],
    ['skill|skills|stack|technology|technologies|tools|languages|language|programming|python|rust|javascript|react|sql|docker|code|node|typescript', 'Languages: Python, Rust, JavaScript, TypeScript and SQL. I also work with FastAPI, Node.js, React, PostgreSQL, Docker, Linux, Microsoft 365 and Google Workspace.', 'skills.html', 'Skills'],
    ['crm|dialer|youtube|fleet', 'My private work includes a CRM for a repair company, an enterprise CRM and Auto Dialer Pro for clients, dispatch and fleet software at IGET Solutions, and automated YouTube channels.', 'projects.html', 'Projects'],
    ['project|projects|portfolio|built|build|github|repo|repos|open|source', 'Public projects, with their code on GitHub: ' + list(window.FACTS.code) + '. ' + list(window.FACTS.live) + ' also run in your browser. ' + list(window.FACTS.projects.map(p => p[0]).filter(n => !window.FACTS.code.includes(n))) + ' have private code.', 'projects.html', 'Projects'],
    ...window.FACTS.projects.map(([n, s, u, d]) => [n.toLowerCase().replace(/[ -]/g, '|').replace(/\|(bot|search)$/, ''), d + ' Built with ' + s + '.', u, n, 3]),
    ['hire|hiring|available|availability|freelance|open|work|opportunity|opportunities|recruiter|salary|rate|rates|price|cost', (window.FACTS.availability ? window.FACTS.availability + ' ' : '') + 'Email me at ' + window.FACTS.email + ' and tell me about the role or the project.', 'contact.html', 'Contact'],
    ['contact|reach|email|mail|linkedin|message|phone|whatsapp|connect|talk', 'You can email me at ' + window.FACTS.email + ' or send me a message on LinkedIn.', 'contact.html', 'Contact'],
    ['education|study|studies|studying|student|university|degree|avionics|superior|aviation|pilot|college', 'I have been studying avionics engineering at The Superior University since October 2022.', 'about.html', 'About'],
    ['ai|ml|automation|llm|machine|learning|artificial|intelligence|model|models|chatbot', 'I work on AI related to Hungarian law, automate routine business tasks, and have built AI projects such as Jarvis, an assistant that runs on local models.', 'projects.html', 'Projects'],
    ['cv|resume|résumé|download|pdf', 'You can read my CV online or download it as a PDF.', 'cv.html', 'CV'],
    ['hi|hello|hey|salam|assalam', 'Hello! Ask about my work, projects, certificates or skills.', 'projects.html', 'Projects']
  ].map(([k, ...r]) => [new Set(k.split('|')), ...r]);
  const answer = q => {
    const words = q.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/);
    let best = null, top = 0;
    for (const e of KB) {
      // generic words lose ties to specific ones; a project's own name beats both
      const s = words.reduce((n, w) => n + (e[0].has(w) ? e[4] || (w === 'work' ? 1.5 : w === 'ceh' ? 3 : /^(who|about|abuzar|it|hi|hello|hey|where|open|before|based)$/.test(w) ? 1 : 2) : 0), 0);
      if (s > top) { top = s; best = e; }
    }
    return best;
  };

  /* ---- the shell: used on the About page and in the "Ask about me" panel ---- */
  const F = window.FACTS, link = (t, href) => ({ t, href }), key = t => ({ t, key: 1 });
  const PAGES = { home: '/', projects: '/projects.html', certificates: '/certificates.html', experience: '/experience.html', skills: '/skills.html', about: '/about.html', contact: '/contact.html', cv: '/cv.html' };
  const TOPIC = {
    about: () => F.man.flatMap(([h, t]) => [[key(h)], '    ' + t]),
    projects: () => [...F.projects.map(([n, s, u]) => [link(n, u), '  ' + s]), '', ['More: ', link('projects page', PAGES.projects)]],
    experience: () => F.jobs.flatMap(([t, o, d]) => [[key(t)], '    ' + o, '    ' + d]),
    skills: () => F.skills.flatMap(([g, l]) => [[key(g)], '    ' + l]),
    certificates: () => [...F.certs.map(([t, i, u]) => [link(t, u), '  ' + i]), '', ['All ' + F.certCount + ': ', link('certificates page', PAGES.certificates)]],
    education: () => F.education.flatMap(([a, b, c]) => [[key(a)], '    ' + b + (c ? ', ' + c : '')]),
    contact: () => [['Email     ', link(F.email, 'mailto:' + F.email)], ['LinkedIn  ', link('muhammad-abu-zar-qureshi', F.linkedin)], ['GitHub    ', link('muhammadabuzarqureshi', F.github)]],
    cv: () => [['Read it online: ', link('cv.html', PAGES.cv)], ['Download: ', link('CV as PDF', F.pdf)]]
  };
  const FILES = { 'about.txt': 'about', 'projects/': 'projects', 'experience.txt': 'experience', 'skills.txt': 'skills', 'certificates/': 'certificates', 'education.txt': 'education', 'contact.txt': 'contact', 'cv.pdf': 'cv' };
  const topic = a => { a = (a || '').toLowerCase().replace(/^[./~]+|\/$|\.(txt|pdf|html)$/g, ''); return a === 'abuzar' || a === 'me' ? 'about' : TOPIC[a] ? a : null; };
  const HELP = [['man abuzar', 'who I am'], ['projects', 'what I have built'], ['experience', 'where I have worked'], ['skills', 'what I work with'], ['certificates', 'with links'], ['education', 'what I have studied'], ['contact', 'how to reach me'], ['cv', 'read or download'], ['ls, cat, open', 'look around'], ['theme', 'dark or light'], ['clear', 'empty the screen']];
  const COMMANDS = ['help', 'man', 'whoami', 'ls', 'cat', 'open', 'date', 'theme', 'history', 'clear', 'exit', ...Object.keys(TOPIC)];

  function shell(box, close) {
    const out = $('.tout', box), form = $('form', box), inp = $('input', box), past = []; let at = 0;
    const row = line => {
      const d = document.createElement('div');
      for (const p of Array.isArray(line) ? line : [line]) {
        if (typeof p === 'string') { d.append(p); continue; }
        const n = document.createElement(p.href ? 'a' : 'b'); n.textContent = p.t; if (p.href) n.href = p.href; d.append(n);
      }
      if (!d.textContent) d.textContent = '\u00a0';
      return d;
    };
    const ask = q => { const hit = answer(q); return hit ? [hit[1], ['See ', link(hit[3], /^(\/|https:)/.test(hit[2]) ? hit[2] : '/' + hit[2])]] : null; };
    const exec = raw => {
      const [cmd, ...args] = raw.trim().split(/\s+/), c = cmd.toLowerCase().replace(/[?!.,]+$/, ''), t = topic(args[0]);
      if (!args.length && TOPIC[c]) return TOPIC[c]();
      if (args.length < 2) switch (c) {
        case 'help': return [...HELP.map(([a, b]) => [key(a.padEnd(14)), b]), '', 'Or just ask a question in plain English.'];
        case 'man': if (t) return TOPIC[t](); return [args[0] ? 'No manual entry for ' + args[0] : 'What manual page do you want? Try: man abuzar'];
        case 'whoami': return ['guest', ['If you meant me, try ', key('man abuzar')]];
        case 'ls': if (!args[0]) return Object.keys(FILES).map(f => f.endsWith('/') ? [key(f)] : f); if (t) return TOPIC[t](); return ['ls: ' + args[0] + ': no such file or folder'];
        case 'cat': if (t) return TOPIC[t](); return [args[0] ? 'cat: ' + args[0] + ': no such file' : 'Which file? Type ls to see them.'];
        case 'open': case 'cd': { const p = PAGES[(args[0] || '').toLowerCase().replace(/\/$|\.(txt|pdf|html)$/g, '')]; if (p) { location.href = p; return ['Opening ' + args[0] + '...']; } return ['Pages: ' + Object.keys(PAGES).join(', ')]; }
        case 'date': return [new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Karachi' }).format(new Date()) + ' in Lahore'];
        case 'theme': $('#theme').click(); return ['Switched to ' + (root.dataset.theme === 'light' ? 'light' : 'dark') + '.'];
        case 'history': return past.map((p, i) => String(i + 1).padStart(3) + '  ' + p);
        case 'exit': if (close) { close(); return []; } return ['This one stays open. Type clear for an empty screen.'];
      }
      if (c === 'sudo') return ['guest is not in the sudoers file. Nice try.'];
      return ask(raw) || [args.length ? "That isn't covered on this site. Type help for a list of commands." : cmd + ': command not found. Type help.'];
    };
    const run = raw => {
      raw = raw.trim(); if (!raw) return;
      past.push(raw); at = past.length;
      if (raw.toLowerCase() === 'clear') { out.replaceChildren(); return; }
      const e = document.createElement('div'); e.className = 'cmd'; e.textContent = raw;
      out.append(e, ...exec(raw).map(row));
      out.scrollTop = e.offsetTop - out.offsetTop - 14;
    };
    form.addEventListener('submit', e => { e.preventDefault(); run(inp.value); inp.value = ''; });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = past[at] || ''; }
      // Tab completes a half-typed word; otherwise it moves focus as usual
      if (e.key === 'Tab' && !e.shiftKey && inp.value) {
        const w = inp.value.split(' '), last = w.pop().toLowerCase(), pool = w.length ? ['abuzar', ...Object.keys(FILES)] : COMMANDS, m = last ? pool.filter(x => x.startsWith(last) && x !== last) : [];
        if (m.length === 1) { e.preventDefault(); inp.value = [...w, m[0]].join(' '); }
      }
    });
    $$('.keys button', box).forEach(b => b.addEventListener('click', () => run(b.textContent)));
    out.addEventListener('click', e => { if (!e.target.closest('a') && !String(getSelection())) inp.focus({ preventScroll: true }); });
    return inp;
  }

  const page = $('.bio .term'); if (page) shell(page);
  if (panel) {
    const field = shell(panel, () => show(false));
    show = on => { panel.hidden = !on; askBtn.setAttribute('aria-expanded', on); (on ? field : askBtn).focus(); };
    askBtn.addEventListener('click', () => { const on = panel.hidden; menu(false); show(on); });
    $('.tbar button', panel).addEventListener('click', () => show(false));
  }
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (panel && !panel.hidden) show(false); else if (top.classList.contains('open')) { menu(false); burger.focus(); } });
})();
