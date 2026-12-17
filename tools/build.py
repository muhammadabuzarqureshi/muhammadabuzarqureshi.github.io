"""Builds every page from tools/content.py. Run: python tools/build.py
Standard library only. Output goes to the repository root."""
import datetime, hashlib, html, json, pathlib, re
from content import *

ROOT = pathlib.Path(__file__).resolve().parent.parent
TODAY = datetime.date.today()


def save(path, text):
    (ROOT / path).write_text(text, encoding="utf-8", newline="\n")


PDF = "/assets/Muhammad-Abu-Zar-Qureshi-CV.pdf"
# What the shell can print, taken from content.py
save("assets/facts.js", "window.FACTS = " + json.dumps({
    "man": MAN, "projects": [[n, s, f"{GH}/{r}"] for n, _, _, s, r in PROJECTS], "jobs": [[t, o, d] for t, o, d, *_ in JOBS],
    "skills": [[g, ", ".join(t for _, t in items)] for g, items in STACK], "certs": [[t, i, l] for t, i, _, l, *_ in FEATURED],
    "education": EDUCATION, "email": EMAIL, "linkedin": LI, "github": GH, "pdf": PDF}, ensure_ascii=False, indent=1) + ";\n")
# Changes with the files, so browsers never mix old styles with new pages.
VER = hashlib.sha1((ROOT / "assets/site.css").read_bytes() + (ROOT / "assets/site.js").read_bytes() + (ROOT / "assets/facts.js").read_bytes()).hexdigest()[:8]


# ---------------------------------------------------------------- drawings
def icon(name):
    if not name:
        return ""
    s = (ROOT / f"assets/icons/{name}.svg").read_text(encoding="utf-8")
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + "".join(f'<path d="{d}"/>' for d in re.findall(r'<path d="([^"]+)"', s)) + "</svg>"


def mark(uid):
    """The logo: an attitude indicator in a slight bank."""
    return (f'<svg viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="{uid}"><circle cx="24" cy="24" r="20"/></clipPath></defs>'
            f'<g clip-path="url(#{uid})"><g transform="rotate(-18 24 24)"><path fill="#8fb4d9" d="M-10-10h70v34h-70z"/><path fill="#ff5a1f" d="M-10 24h70v34h-70z"/><path stroke="#fff" stroke-width="2.4" d="M-10 24h70"/></g></g>'
            '<circle cx="24" cy="24" r="21.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M10 24h9l5 5 5-5h9" fill="none" stroke="#111" stroke-width="3.4" stroke-linejoin="round"/></svg>')


def line(d):
    return f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{d}"/></svg>'


TICKS = "".join(f'<path d="M50 4v{8 if a % 30 == 0 else 5}" transform="rotate({a} 50 50)"/>' for a in (-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60))
INSTRUMENT = f'''<svg class="ai" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#17181a"/><circle cx="50" cy="50" r="48.8" fill="none" stroke="#3a3c3f" stroke-width="1.4"/><defs><clipPath id="ai"><circle cx="50" cy="50" r="36"/></clipPath></defs><g clip-path="url(#ai)"><g class="ball"><path fill="#8fb4d9" d="M-50-50h200V50H-50z"/><path fill="#ff5a1f" d="M-50 50h200v100H-50z"/><g stroke="#fff" stroke-width="1.3"><path d="M-50 50h200" stroke-width="1.8"/><path d="M41 41h18M36 32h28M41 59h18M36 68h28"/></g></g></g><g stroke="#f4f2ed" stroke-width="1.5">{TICKS}</g><path d="M22 50h17l5 5M78 50H61l-5 5" fill="none" stroke="#111" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="2.6" fill="#111"/></svg>'''

RADAR = '<svg class="art" viewBox="0 0 900 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#101214" d="M0 0h900v900H0z"/><g fill="none" stroke="#3b4044" stroke-width="2"><circle cx="450" cy="350" r="90"/><circle cx="450" cy="350" r="180"/><circle cx="450" cy="350" r="270"/><circle cx="450" cy="350" r="360"/><path d="M450-10v720M90 350h720"/></g><path d="M450 350 705 95A360 360 0 0 0 450-10z" fill="#ff5a1f" opacity=".22"/><path d="M450 350 705 95" stroke="#ff5a1f" stroke-width="5"/><g fill="#8fb4d9"><circle cx="330" cy="250" r="13"/><circle cx="365" cy="470" r="13"/><circle cx="585" cy="430" r="13"/><circle cx="240" cy="400" r="13"/></g><path d="M545 175h44v44h-44z" fill="none" stroke="#ff5a1f" stroke-width="6"/><path fill="#ff5a1f" d="M558 188h18v18h-18z"/></svg>'


def portrait(extra=""):
    return f'<img src="/assets/img/portrait.webp" alt="Abu Zar at the controls of a light aircraft, in uniform" width="460" height="460"{extra}>'


# ---------------------------------------------------------------- shared page shell
PERSON = {
    "@type": "Person", "@id": SITE + "/#person", "name": NAME, "alternateName": ["Muhammad Abuzar Qureshi", "Abu Zar Qureshi"],
    "url": SITE + "/", "image": SITE + "/assets/img/portrait.jpg", "jobTitle": ["Software Developer", "IT Manager"],
    "description": "Software developer and IT manager in Lahore, Pakistan, working remotely with Hungary.",
    "address": {"@type": "PostalAddress", "addressLocality": "Lahore", "addressCountry": "PK"},
    "worksFor": [{"@type": "Organization", "name": "Kiss Péter Pál E.V."}, {"@type": "Organization", "name": "Siddiqia Rice Mills"}],
    "affiliation": {"@type": "CollegeOrUniversity", "name": "The Superior University"},
    "knowsAbout": ["Software development", "IT management", "Cybersecurity", "AI automation", "Python", "Rust", "API integration", "ERP administration", "ISO/IEC 27001"],
    "hasCredential": [{"@type": "EducationalOccupationalCredential", "name": c[0]} for c in FEATURED[:4]],
    "sameAs": [LI, GH],
}


def page(path, title, desc, body, ld=None, index=True):
    here = "/" if path == "index.html" else "/" + path
    nav = "".join(f'<a href="{h}"' + (' aria-current="page"' if h == here else "") + f">{t}</a>" for h, t in NAV)
    links = "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in NAV)
    ldjson = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n' if ld else ""
    robots = f'<link rel="canonical" href="{SITE}{here}">' if index else '<meta name="robots" content="noindex">'
    save(path, f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'self'; form-action 'self'">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE}{here}">
<meta property="og:image" content="{SITE}/assets/img/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/icon-180.png">
<link rel="preload" href="/assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
<script src="/assets/theme.js"></script>
<link rel="stylesheet" href="/assets/site.css?v={VER}">
<script src="/assets/facts.js?v={VER}" defer></script>
<script src="/assets/site.js?v={VER}" defer></script>
{ldjson}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
<a class="mark" href="/">{mark("m1")}<span>Abu Zar</span></a>
<nav class="pill" id="nav" aria-label="Main">{nav}</nav>
<div class="tools">
<button class="ico" id="theme" type="button" aria-label="Switch between dark and light theme"><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/></svg></button>
<button class="ico burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav">{line("M4 8h16M9 16h11")}</button>
</div>
</header>
<main id="main">
{body}
</main>
<footer>
<div class="ft">
<div><a class="mark" href="/">{mark("m2")}<span>{NAME}</span></a><p>Software developer and IT manager in Lahore, Pakistan, working remotely with Hungary.</p><p>&copy; {TODAY.year} {NAME}</p></div>
<div><h2>Pages</h2><ul>{links}</ul></div>
<div><h2>Elsewhere</h2><ul><li><a href="mailto:{EMAIL}">Email</a></li><li><a href="{LI}" rel="me noopener">LinkedIn</a></li><li><a href="{GH}" rel="me noopener">GitHub</a></li><li><a href="/cv.html">CV</a></li></ul></div>
</div>
<svg class="big" viewBox="0 0 1000 178" aria-hidden="true"><text x="500" y="166" text-anchor="middle" font-size="214" textLength="985" lengthAdjust="spacingAndGlyphs">QURESHI</text></svg>
</footer>
<button id="ask" type="button" aria-expanded="false" aria-controls="panel">&gt;_ Ask<span>&nbsp;about me</span></button>
<section id="panel" class="term" aria-label="Shell: ask about Abu Zar" hidden>
<div class="tbar"><span>guest@abuzar: ~</span><button type="button" aria-label="Close">{line("M6 6l12 12M18 6 6 18")}</button></div>
<div class="tout" role="log" tabindex="0" aria-label="Output"><div>Type <b>help</b> for commands, or ask a question in plain English.</div></div>
{shell_input("panel", ("help", "projects", "experience", "contact"))}
</section>
</body>
</html>
''')


def shell_input(uid, keys):
    return ('<div class="keys">' + "".join(f'<button type="button">{k}</button>' for k in keys) + "</div>"
            f'<form class="tin"><label for="sh-{uid}">guest@abuzar:~$</label><input id="sh-{uid}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type a command or a question"></form>')


def hero(title, lead, extra=""):
    return f'<section class="hero page"><canvas aria-hidden="true"></canvas><div class="in"><h1 class="display">{title}</h1><p class="lead">{lead}</p>{extra}</div></section>'


def section(inner, first=False):
    return f'<section class="sec{" tight" if first else ""}"><div class="in">{inner}</div></section>'


def panels():
    out = ""
    for i, (name, img, text, stack, repo) in enumerate(PROJECTS):
        art = f'<img class="art" src="/assets/img/{img}.webp" alt="" width="900" height="900" loading="lazy">' if img else RADAR
        out += (f'<article class="pj{" on" if i == 0 else ""}">{art}<button class="open" type="button" aria-label="Show {name}"><span>{name}</span></button>'
                f'<div class="info"><h3>{name}</h3><p>{text}</p><p class="stack">{stack}</p><a href="{GH}/{repo}" rel="noopener">View {name} on GitHub</a></div></article>')
    return f'<div class="panels">{out}</div>'


def chips(items):
    return '<ul class="chips">' + "".join(f"<li>{icon(k)}{t}</li>" for k, t in items) + "</ul>"


def rows(items):
    return '<ul class="rows">' + "".join(f'<li><div><h3>{a}</h3>' + (f'<p class="at">{b}</p>' if b else "") + f"</div><p>{c}</p></li>" for a, b, c in items) + "</ul>"


# ---------------------------------------------------------------- home
tabs = "".join(f'<button role="tab" type="button" id="t{i}" aria-controls="c{i}">{n}</button>' for i, (n, _) in enumerate(STACK))
deck = "".join(f'<section class="card" role="tabpanel" id="c{i}" aria-labelledby="t{i}"><h3>{n}</h3>{chips(items)}</section>' for i, (n, items) in enumerate(STACK))
page("index.html", f"{NAME} | Software Developer and IT Manager", f"{NAME} is a software developer and IT manager in Lahore, Pakistan, building backend systems and AI tools for a team in Hungary.", f'''
<section class="hero home"><canvas aria-hidden="true"></canvas><div class="in">
<div><p class="hello">Hello, I'm</p><h1 class="display"><span>Muhammad </span><span>Abu Zar </span><span><em class="hi">Qureshi</em></span></h1>
<p class="role"><b data-roles="{html.escape(json.dumps(ROLES))}">{ROLES[0]}</b></p>
<p class="lead">I build backend systems and AI tools, including software for Hungarian law, and I run the IT at Siddiqia Rice Mills in Lahore.</p>
<div class="btns"><a class="btn go" href="/projects.html">View projects</a><a class="btn" href="/contact.html">Get in touch</a><a class="btn" href="/cv.html">CV</a></div></div>
<div class="shot">{portrait(' fetchpriority="high"')}{INSTRUMENT}<span class="place">Lahore, Pakistan</span></div>
</div></section>
''' + section(f'<h2>Things I\'ve <em class="hi">built</em></h2><p class="lead">Five open-source projects, from security tools in Rust to AI assistants.</p>{panels()}') + '''
<section class="sec route"><div class="in"><div><h2>Lahore to <em class="hi">Hungary and the USA</em></h2><p class="lead">I live in Lahore and work remotely with both. Hungary shares a good part of my working day, and my evening is morning on the US East Coast.</p>
<dl class="clocks"><div><dt>Lahore</dt><dd data-tz="Asia/Karachi">UTC+5</dd></div><div><dt>Budapest</dt><dd data-tz="Europe/Budapest">UTC+1</dd></div><div><dt>US East Coast</dt><dd data-tz="America/New_York">UTC-5</dd></div></dl></div>
<canvas id="globe" role="img" aria-label="Globe showing routes from Lahore to Budapest and to the USA"></canvas></div></section>
''' + f'<section class="sec"><div class="in deckwrap"><div><h2>Tech <em class="hi">stack</em></h2><div class="tabs" role="tablist" aria-label="Technology groups">{tabs}</div><div class="btns"><a class="btn" href="/skills.html">Where I\'ve used them</a></div></div><div class="deck">{deck}</div></div></section>',
     ld={"@context": "https://schema.org", "@graph": [{"@type": "WebSite", "@id": SITE + "/#website", "url": SITE + "/", "name": NAME, "inLanguage": "en"}, {"@type": "ProfilePage", "url": SITE + "/", "dateModified": str(TODAY), "mainEntity": {"@id": SITE + "/#person"}}, PERSON]})

# ---------------------------------------------------------------- projects
page("projects.html", f"Projects | {NAME}", f"Open-source projects by {NAME}: IFF-Sentinel, NullPath, Jarvis, PackFocus-Bot and Achivex Search, plus client and company work.",
     hero('My <em class="hi">projects</em>', "Security tools, AI assistants and a search engine. The code for each one is public.")
     + section(f'<h2>Open <em class="hi">source</em></h2>{panels()}', True)
     + section(f'<h2>Work for <em class="hi">companies</em></h2><p class="lead">This code is private, so here is what each job covers.</p>{rows(COMPANY_WORK)}', True)
     + section(f'<h2>Private <em class="hi">automation</em></h2>{rows(PRIVATE_WORK)}', True))

# ---------------------------------------------------------------- certificates
fan = "".join(f'<article class="cert"><div class="pic{" logo" if lg else ""}"><img src="/assets/img/certs/{im}.webp" alt="{al}"></div><div class="tx"><h3>{t}</h3><p>{i}</p><p>{d}</p><a href="{l}" rel="noopener" aria-label="Verify certificate: {t}">Verify certificate</a></div></article>' for t, i, d, l, im, lg, al in (FEATURED[k] for k in (3, 1, 0, 2, 4)))  # ISO 27001 in the middle
more = "".join(f'<li><img src="/assets/img/certs/{im}.webp" alt="" width="46" height="46" loading="lazy"><div><b>{t}</b><span>{d}</span></div></li>' for t, d, im in MORE_CERTS)
page("certificates.html", f"Certificates | {NAME}", f"Certificates held by {NAME}, including ISO/IEC 27001:2022 Lead Auditor, Google Cybersecurity and Machine Learning with Python, with links to verify them.",
     hero('My <em class="hi">certificates</em>', "Fifteen certificates in security, programming and management. These five link straight to the issuer, so you can check them.") + f'''
<section aria-label="Certificates you can verify"><div class="fan" tabindex="0" role="group" aria-label="Certificates, scroll sideways">{fan}</div>
<div class="arrows"><button class="ico" type="button" data-d="-1" aria-label="Previous certificate">{line("M15 5l-7 7 7 7")}</button><button class="ico" type="button" data-d="1" aria-label="Next certificate">{line("M9 5l7 7-7 7")}</button></div></section>
''' + section(f'<h2>Also <em class="hi">completed</em></h2><ul class="more">{more}</ul><div class="btns"><a class="btn" href="{CERTS_LI}" rel="noopener">See all on LinkedIn</a></div>'))

# ---------------------------------------------------------------- experience
bars = ""
for t, _, _, s, e, now, _ in JOBS:
    if s is None:
        continue
    inside = e - s > 20
    bars += f'<li class="{"now" if now else ""}">' + ("" if inside else f'<b style="grid-column:1/{s}">{t}</b>') + f'<span style="grid-column:{s}/{e}">{t if inside else ""}</span></li>'
logbook = f'''<div class="log" aria-hidden="true"><ol>{bars}<li class="side"><span style="grid-column:1/52">Avionics engineering, The Superior University</span></li></ol><div class="years"><span style="grid-column:1/4">2022</span><span style="grid-column:4/16">2023</span><span style="grid-column:16/28">2024</span><span style="grid-column:28/40">2025</span><span style="grid-column:40/52">2026</span></div></div>'''
jobs = "".join(f'<article class="job{" now" if c else ""}" style="--i:{i}"><div><span class="when">{d}</span><h3>{t}</h3><p class="who">{o}</p></div><ul class="dots">{"".join(f"<li>{p}</li>" for p in pts)}</ul></article>' for i, (t, o, d, _, _, c, pts) in enumerate(JOBS))
page("experience.html", f"Experience | {NAME}", f"Work experience of {NAME}: Software Developer for Kiss Péter Pál E.V. in Hungary, IT Manager at Siddiqia Rice Mills, and earlier roles at IGET Solutions and Zunair and Co.",
     hero('My <em class="hi">experience</em>', "From running operations to running IT, and now building software. Several of these roles overlapped.", logbook)
     + section(f'<h2>Role by <em class="hi">role</em></h2><div class="jobs">{jobs}</div>', True)
     + section(f'<h2>My <em class="hi">education</em></h2>{rows([(a, b, c) for a, b, c in EDUCATION])}<div class="btns"><a class="btn go" href="/cv.html">View CV</a></div>', True))

# ---------------------------------------------------------------- skills
page("skills.html", f"Skills | {NAME}", f"Skills of {NAME} and where he has used them: Python, Rust, Node.js, React, AI tools, ERP, networks and security.",
     hero('My <em class="hi">skills</em>', "What I work with, and where I've used it.")
     + section(rows([(a, "", b) for a, b in USED]), True)
     + section('<h2>Tools by <em class="hi">group</em></h2>' + "".join(f'<h3 class="grp">{n}</h3>{chips(i)}' for n, i in STACK) + '<div class="btns"><a class="btn go" href="/projects.html">View projects</a><a class="btn" href="/certificates.html">Certificates</a></div>', True))

# ---------------------------------------------------------------- about
page("about.html", f"About {NAME}", f"About {NAME}, a software developer and IT manager in Lahore, Pakistan, who studies avionics and works remotely with Hungary.",
     hero('About <em class="hi">me</em>', "Software, IT and aircraft electronics, all from Lahore.") + f'''
<section class="sec tight"><div class="in bio">{portrait()}<div class="term">
<div class="tbar"><span>guest@abuzar: ~</span></div>
<div class="tout" role="log" tabindex="0" aria-label="Output"><div class="cmd">man abuzar</div><dl>{"".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in MAN)}</dl></div>
{shell_input("about", ("help", "projects", "experience", "skills", "contact", "cv"))}
</div></div></section>
''' + section(f'<h2>Quick <em class="hi">answers</em></h2><div class="faq">{"".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in FAQ)}</div>', True),
     ld={"@context": "https://schema.org", "@type": "ProfilePage", "url": SITE + "/about.html", "mainEntity": PERSON})

# ---------------------------------------------------------------- contact and 404
page("contact.html", f"Contact {NAME}", f"Contact {NAME}, software developer and IT manager in Lahore, Pakistan, by email or through LinkedIn and GitHub.",
     hero('Let\'s <em class="hi">talk</em>', "About a project, a role, or something broken that needs fixing. Send an email or a LinkedIn message.") + f'''
<section class="sec tight"><div class="in reach"><a class="go" href="mailto:{EMAIL}"><span>{EMAIL}</span><b>Email</b></a><a href="{LI}" rel="me noopener"><span>Send me a message</span><b>LinkedIn</b></a><a href="{GH}" rel="me noopener"><span>Read my code</span><b>GitHub</b></a></div></section>''')
page("404.html", f"Page not found | {NAME}", "This page does not exist.", hero('Off <em class="hi">course</em>', "There is no page at this address.", '<div class="btns"><a class="btn go" href="/">Go to the home page</a></div>'), index=False)

# ---------------------------------------------------------------- CV (standalone, made to print on A4)
cv_jobs = "".join(f'<div class="j"><h3>{t}</h3><p class="d">{d}</p><p class="o">{o}</p><ul>{"".join(f"<li>{p}</li>" for p in pts)}</ul></div>' for t, o, d, _, _, _, pts in JOBS)
cv_projects = "".join(f'<div class="j"><h3><a href="{GH}/{r}">{n}</a></h3><p class="o">{s}</p><p>{d}</p></div>' for n, _, d, s, r in PROJECTS[:3])
cv_projects += f'<p><strong>Also public:</strong> PackFocus-Bot and Achivex Search (JavaScript)</p>'
cv_projects += "".join(f"<p><strong>{a}:</strong> {c}</p>" for a, _, c in (COMPANY_WORK[2], *PRIVATE_WORK))
cv_edu = "".join(f'<div class="j"><h3>{a}</h3><p class="d">{c}</p><p class="o">{b}</p></div>' for a, b, c in EDUCATION)
cv_certs = "".join(f'<li><a href="{l}">{t}</a>, {i}, {d}</li>' for t, i, d, l, *_ in FEATURED[:4]) + f'<li>Ethical Hacking Essentials, EC-Council, Jun 2024</li><li><a href="{CERTS_LI}">All 15 certificates on LinkedIn</a></li>'
cv_skills = "".join(f"<p><strong>{n}:</strong> {', '.join(t for _, t in items)}</p>" for n, items in STACK)
save("cv.html", f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CV | {NAME}</title><meta name="description" content="CV of {NAME}, software developer and IT manager in Lahore, Pakistan.">
<link rel="canonical" href="{SITE}/cv.html"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="CV | {NAME}"><meta property="og:url" content="{SITE}/cv.html"><meta property="og:image" content="{SITE}/assets/img/share.jpg">
<link rel="stylesheet" href="/assets/cv.css"></head>
<body><div class="bar"><a href="/">Back to the site</a><a class="go" href="/assets/Muhammad-Abu-Zar-Qureshi-CV.pdf" download>Download PDF</a></div>
<main><h1>{NAME}</h1><p class="r">Software Developer, IT Manager, Cybersecurity and AI Automation</p>
<p class="c">Lahore, Pakistan &middot; <a href="mailto:{EMAIL}">{EMAIL}</a> &middot; <a href="{SITE}/">muhammadabuzarqureshi.github.io</a> &middot; <a href="{LI}">LinkedIn</a> &middot; <a href="{GH}">GitHub</a></p>
<h2>Profile</h2><p>Software developer and IT manager with experience in backend and API integration, IT operations, user support, cybersecurity and AI automation. Currently working remotely with a Hungarian company on AI systems for Hungarian law, and supporting ERP, Microsoft 365, Google Workspace, networks and users as IT manager. I build reliable software, keep business systems running, automate repetitive work and support non-technical users clearly.</p>
<h2>Experience</h2>{cv_jobs}
<h2>Projects</h2>{cv_projects}
<h2>Skills</h2>{cv_skills}
<h2>Certificates</h2><ul>{cv_certs}</ul>
<h2>Education</h2>{cv_edu}
</main></body></html>
''')

# ---------------------------------------------------------------- icon, sitemap, checks
save("assets/favicon.svg", mark("f").replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace("currentColor", "#2a2c2e"))
urls = [h for h, _ in NAV] + ["/cv.html"]
save("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls) + "</urlset>\n")

problems = []
for f in ROOT.glob("*.html"):
    t = f.read_text(encoding="utf-8")
    if not t.rstrip().endswith("</html>"):
        problems.append(f"{f.name}: cut off, no closing </html>")
    for u in set(re.findall(r'(?:href|src)="(/[^"#?]*)', t)) | {u.replace(SITE, "") for u in re.findall(r'content="(' + SITE + r'/assets[^"]+)"', t)}:
        if not (ROOT / (u.lstrip("/") or "index.html")).exists():
            problems.append(f"{f.name}: missing file {u}")
print("\n".join(sorted(problems)) or "All pages built and checked.")
raise SystemExit(bool(problems))
