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
    if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
    onTheme.forEach(f => f());
  });
  const top = $('.top'), burger = $('.burger');
  const menu = open => { top.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; };
  burger.addEventListener('click', () => menu(!top.classList.contains('open')));
  matchMedia('(min-width:1001px)').addEventListener('change', e => e.matches && menu(false));

  /* ---- run a canvas loop only while it is on screen ---- */
  function animate(canvas, draw) {
    let on = false, raf = 0, size = { w: 0, h: 0 };
    const ctx = canvas.getContext('2d');
    const fit = () => {
      const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      const old = size; size = { w: b.width, h: b.height };
      canvas.width = b.width * d; canvas.height = b.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      if (old.w !== size.w || !old.h) draw.init && draw.init(size);
      draw(ctx, size);
    };
    const tick = () => { if (!on) return; draw(ctx, size); raf = requestAnimationFrame(tick); };
    new ResizeObserver(fit).observe(canvas);
    new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting && !still; if (on) tick(); }).observe(canvas);
    onTheme.push(fit);
  }

  /* ---- constellation behind page headings: follows the pointer, click for a burst ---- */
  const field = $('.hero > canvas');
  if (field) {
    let pts = [], ink = '', hot = '';
    const m = { x: -999, y: -999 }, R = (a, b) => a + Math.random() * (b - a);
    const mk = (x, y, s = .25, life = Infinity) => ({ x, y, vx: R(-s, s), vy: R(-s, s), life });
    const draw = (c, { w, h }) => {
      c.clearRect(0, 0, w, h);
      pts = pts.filter(p => p.life > 0);
      for (const p of pts) {
        p.life--; p.x += p.vx; p.y += p.vy;
        if (p.life === Infinity) { if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1; } else { p.vx *= .97; p.vy *= .97; }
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
    tint(); onTheme.push(tint); animate(field, draw);
    if (!still) {
      const at = e => { const b = field.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      field.parentElement.addEventListener('pointermove', e => { [m.x, m.y] = at(e); });
      field.parentElement.addEventListener('pointerleave', () => { m.x = m.y = -999; });
      field.parentElement.addEventListener('click', e => { const [x, y] = at(e); if (pts.length < 180) for (let i = 0; i < 18; i++) pts.push(mk(x, y, 4, R(90, 150))); });
    }
  }

  /* ---- attitude indicator banks with the pointer ---- */
  const ball = $('.ai .ball');
  if (ball && !still) addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    ball.style.transform = `rotate(${(-x * 44).toFixed(1)}deg) translateY(${(y * 22).toFixed(1)}px)`;
  }, { passive: true });

  /* ---- role line: one pass through the list, then rests on the first ---- */
  const role = $('.role b');
  if (role && !still) {
    const list = JSON.parse(role.dataset.roles); let i = 0;
    const next = () => {
      i++; const word = list[i % list.length]; let n = 0;
      const t = setInterval(() => { role.textContent = word.slice(0, ++n); if (n >= word.length) { clearInterval(t); if (i < list.length) setTimeout(next, 1900); } }, 38);
    };
    setTimeout(next, 2200);
  }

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

  /* ---- project panels ---- */
  const pj = $$('.pj');
  pj.forEach(p => {
    const open = () => pj.forEach(q => q.classList.toggle('on', q === p));
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(); });
    $('.open', p).addEventListener('click', () => { open(); $('.info a', p).focus({ preventScroll: true }); });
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
    const draw = (c, { w, h }) => {
      c.clearRect(0, 0, w, h);
      const r = Math.min(w, h) * .44, P = ([x, y]) => [w / 2 + x * r, h / 2 - y * r];
      const path = (fn, n) => { c.beginPath(); let pen = false; for (let i = 0; i <= n; i++) { const q = fn(i / n); if (q[2] < 0) { pen = false; continue; } const [x, y] = P(q); pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } c.stroke(); };
      c.lineWidth = 1; c.strokeStyle = ink; c.globalAlpha = .32;
      for (let la = -75; la <= 75; la += 15) path(k => spin(v(la, k * 360)), 72);
      for (let lo = 0; lo < 360; lo += 15) path(k => spin(v(-90 + k * 180, lo)), 36);
      c.globalAlpha = .8; c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = hot; c.lineWidth = 2.5; arcs.forEach(f => path(f, 64));
      if (!drag && !still) t = (t + .0035) % 1;
      for (const f of arcs) { const pl = f(still ? .5 : t); if (pl[2] < 0) continue; const [x, y] = P(pl); c.fillStyle = txt; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      for (const [p, n, dx, al] of [[a, A[2], 14, 'left'], [b, B[2], -14, 'right'], [us, C[2], -14, 'right']]) {
        const q = spin(p); if (q[2] < 0) continue; const [x, y] = P(q);
        c.fillStyle = hot; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
        c.fillStyle = txt; c.font = '700 17px Archivo, Arial'; c.textAlign = al;
        if (x + dx + c.measureText(n).width > w && al === 'left') { c.textAlign = 'right'; c.fillText(n, w - 2, y + 28); } else c.fillText(n, x + dx, y + 6);
      }
    };
    const tint = () => { ink = css('--muted'); hot = css('--signal'); txt = css('--text'); };
    tint(); onTheme.push(tint); animate(globe, draw);
    globe.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; globe.setPointerCapture(e.pointerId); });
    globe.addEventListener('pointermove', e => { if (!drag) return; ry += (e.clientX - drag[0]) * .006; rx = Math.max(-1.2, Math.min(1.2, rx + (e.clientY - drag[1]) * .006)); drag = [e.clientX, e.clientY]; });
    ['pointerup', 'pointercancel'].forEach(n => globe.addEventListener(n, () => { drag = null; }));
    const tm = () => $$('[data-tz]').forEach(d => { d.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: d.dataset.tz }).format(new Date()); });
    tm(); setInterval(tm, 10000);
  }

  /* ---- footer name draws itself once ---- */
  const big = $('.big');
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { big.classList.add('seen'); o.disconnect(); } })).observe(big);

  /* ---- "Ask about me": keyword lookup over the facts on this site ---- */
  const KB = [
    ['who|introduce|yourself|abuzar|profile|about', 'Muhammad Abu Zar Qureshi is a software developer and IT manager in Lahore, Pakistan. He develops software remotely for Kiss Péter Pál E.V. in Hungary and manages IT at Siddiqia Rice Mills.', 'about.html', 'About'],
    ['where|located|location|live|lives|based|city|country|lahore|pakistan|timezone', 'He is based in Lahore, Pakistan, and works remotely with Hungary and the USA.', 'about.html', 'About'],
    ['hungary|hungarian|kiss|peter|law|legal|remote|remotely', 'Since July 2026 he has worked remotely for Kiss Péter Pál E.V.: software architecture, backend logic, API integration, and AI work related to Hungarian law.', 'experience.html', 'Experience'],
    ['usa|us|america|american|states', 'Besides his work for a Hungarian company, he also works remotely with the USA from Lahore.', 'about.html', 'About'],
    ['siddiqia|rice|mill|mills|erp|microsoft|365|workspace|server|servers|network|networks|admin|it', 'As IT Manager at Siddiqia Rice Mills he looks after the ERP and databases, networks and servers, user access, Microsoft 365, Google Workspace, user support and AI automation.', 'experience.html', 'Experience'],
    ['experience|career|job|jobs|worked|work|years|history|previous|before|iget|roles|role|employer', 'Current roles: Software Developer at Kiss Péter Pál E.V. (since Jul 2026) and IT Manager at Siddiqia Rice Mills (since Mar 2026). Before that he was Head of IT, R&D Engineer and Operations Manager at IGET Solutions, Apr 2023 to Feb 2026, and in 2018 Construction Manager at Zunair and Co.', 'experience.html', 'Experience'],
    ['certificate|certificates|certification|certifications|certified|credential|credentials|iso|27001|auditor|coursera', 'He has 15 certificates, including ISO/IEC 27001:2022 Lead Auditor (Mastermind Assurance), Google Cybersecurity, and Machine Learning with Python (freeCodeCamp).', 'certificates.html', 'Certificates'],
    ['ceh|ethical|hacker|hacking|security|cybersecurity|pentest|penetration', 'His security training covers ISO/IEC 27001:2022 Lead Auditor, Google Cybersecurity, a Certified Ethical Hacking (v12) specialization from LearnKartS, and Ethical Hacking Essentials from EC-Council. He also built IFF-Sentinel, which tests login code for security holes.', 'certificates.html', 'Certificates'],
    ['skill|skills|stack|technology|technologies|tools|languages|language|programming|python|rust|javascript|react|sql|docker|code|node|typescript', 'Languages: Python, Rust, JavaScript, TypeScript and SQL. He also works with FastAPI, Node.js, React, PostgreSQL, Docker, Linux, Microsoft 365 and Google Workspace.', 'skills.html', 'Skills'],
    ['crm|dialer|youtube|fleet', 'His private work includes an enterprise CRM and Auto Dialer Pro for clients, dispatch and fleet software at IGET Solutions, and automated YouTube channels.', 'projects.html', 'Projects'],
    ['project|projects|portfolio|built|build|github|repo|repos|nullpath|sentinel|jarvis|packfocus|achivex|open|source', 'Public projects: IFF-Sentinel and NullPath (Rust), Jarvis (Python), PackFocus-Bot and Achivex Search (JavaScript). All are on GitHub.', 'projects.html', 'Projects'],
    ['contact|reach|email|mail|linkedin|hire|hiring|available|availability|freelance|message|phone|whatsapp|connect|talk', 'The best way to reach him is a message on LinkedIn.', 'contact.html', 'Contact'],
    ['accounting|accountancy|accountant|education|study|studies|studying|student|university|degree|avionics|superior|aviation|pilot|college', 'He has been studying avionics engineering at The Superior University since October 2022. He also studied accountancy at Rise School of Accountancy (ICAP).', 'about.html', 'About'],
    ['ai|ml|automation|llm|machine|learning|artificial|intelligence|model|models|chatbot', 'He works on AI related to Hungarian law, automates routine business tasks, and has built AI projects such as Jarvis, an assistant that runs on local models.', 'projects.html', 'Projects'],
    ['cv|resume|résumé|download|pdf', 'You can read his CV online or download it as a PDF.', 'cv.html', 'CV'],
    ['hi|hello|hey|salam|assalam', 'Hello! Ask about his work, projects, certificates or skills.', 'projects.html', 'Projects']
  ].map(([k, ...r]) => [new Set(k.split('|')), ...r]);
  const answer = q => {
    const words = q.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/);
    let best = null, top = 0;
    for (const e of KB) {
      // generic words lose ties to specific ones
      const s = words.reduce((n, w) => n + (e[0].has(w) ? (w === 'work' ? 1.5 : w === 'ceh' ? 3 : /^(who|about|abuzar|it|hi|hello|hey|where|open|before|based)$/.test(w) ? 1 : 2) : 0), 0);
      if (s > top) { top = s; best = e; }
    }
    return best;
  };
  const ask = $('#ask'), panel = $('#panel'), log = $('.log2', panel), input = $('input', panel);
  const show = on => { panel.hidden = !on; ask.setAttribute('aria-expanded', on); (on ? input : ask).focus(); };
  const say = q => {
    q = q.trim(); if (!q) return;
    const u = document.createElement('p'); u.className = 'q'; u.textContent = q;
    const r = document.createElement('p'); r.className = 'a'; const hit = answer(q);
    if (hit) { r.textContent = hit[1] + ' '; const l = document.createElement('a'); l.href = '/' + hit[2]; l.textContent = 'See ' + hit[3]; r.append(l); }
    else r.textContent = "That isn't covered on this site. Try asking about work, projects, certificates, skills or contact.";
    log.append(u, r); log.scrollTop = log.scrollHeight;
  };
  ask.addEventListener('click', () => show(panel.hidden));
  $('header button', panel).addEventListener('click', () => show(false));
  $$('.sug button', panel).forEach(b => b.addEventListener('click', () => say(b.textContent)));
  $('form', panel).addEventListener('submit', e => { e.preventDefault(); say(input.value); input.value = ''; });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!panel.hidden) show(false); else if (top.classList.contains('open')) { menu(false); burger.focus(); } });
})();
