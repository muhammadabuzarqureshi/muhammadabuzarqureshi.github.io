"""Builds every page from tools/content.py. Run: python tools/build.py
Standard library only. Output goes to the repository root."""
import base64, datetime, hashlib, html, json, os, pathlib, re
from content import *

ROOT = pathlib.Path(__file__).resolve().parent.parent
# BUILD_DATE lets the automated check rebuild the pages exactly as they were committed.
TODAY = datetime.date.fromisoformat(os.environ.get("BUILD_DATE") or str(datetime.date.today()))

MORE_CERTS = [c for c in MORE_CERTS if len(c) < 4 or str(TODAY) < c[3]]
CERT_COUNT = len(FEATURED) + len(MORE_CERTS)
CERT_WORD = {13: "Thirteen", 14: "Fourteen", 15: "Fifteen", 16: "Sixteen", 17: "Seventeen", 18: "Eighteen"}.get(CERT_COUNT, str(CERT_COUNT))
CASE_OF = {c["name"]: k for k, c in CASES.items()}


def save(path, text):
    (ROOT / path).parent.mkdir(exist_ok=True)
    (ROOT / path).write_text(text, encoding="utf-8", newline="\n")


PDF = "/assets/Muhammad-Abu-Zar-Qureshi-CV.pdf"
# What the shell can print, taken from content.py
save("assets/facts.js", "window.FACTS = " + json.dumps({
    "man": MAN, "projects": [[n, s, f"/projects/{CASE_OF[n]}.html" if n in CASE_OF else f"{GH}/{r}", d] for n, _, d, s, r in PROJECTS], "jobs": [[t, o, d] for t, o, d, *_ in JOBS],
    "skills": [[g, ", ".join(t for _, t in items)] for g, items in STACK], "certs": [[t, i, l] for t, i, _, l, *_ in FEATURED],
    "education": EDUCATION, "email": EMAIL, "linkedin": LI, "github": GH, "pdf": PDF, "code": [n for n, *_, r in PROJECTS if r], "live": list(LIVE), "certCount": CERT_COUNT, "availability": AVAILABILITY}, ensure_ascii=False, indent=1) + ";\n")
# Changes with the files, so browsers never mix old styles with new pages.
# Google Analytics. The inline part is allowed by its hash, so the CSP still blocks every other inline script.
GA_ID = "G-J2RLK51PYY"
GA_INLINE = f"""
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', '{GA_ID}');
"""
GA_TAG = f'<script async src="https://www.googletagmanager.com/gtag/js?id={GA_ID}"></script>\n<script>{GA_INLINE}</script>'
GA_SCRIPT = f"https://www.googletagmanager.com 'sha256-{base64.b64encode(hashlib.sha256(GA_INLINE.encode()).digest()).decode()}'"
GA_CONNECT = "https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com"
CSP = f"default-src 'self'; script-src 'self' {GA_SCRIPT}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' {GA_CONNECT}; base-uri 'self'; form-action 'self'"

VER = hashlib.sha1((ROOT / "assets/site.css").read_bytes() + (ROOT / "assets/site.js").read_bytes() + (ROOT / "assets/facts.js").read_bytes() + (ROOT / "assets/theme.js").read_bytes()).hexdigest()[:8]


# ---------------------------------------------------------------- drawings
def icon(name):
    if not name:
        return ""
    s = (ROOT / f"assets/icons/{name}.svg").read_text(encoding="utf-8")
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + "".join(f'<path d="{d}"/>' for d in re.findall(r'<path d="([^"]+)"', s)) + "</svg>"


def line(d):
    return f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{d}"/></svg>'


TICKS = "".join(f'<path d="M50 4v{8 if a % 30 == 0 else 5}" transform="rotate({a} 50 50)"/>' for a in (-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60))
INSTRUMENT = f'''<svg class="ai" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#17181a"/><circle cx="50" cy="50" r="48.8" fill="none" stroke="#3a3c3f" stroke-width="1.4"/><defs><clipPath id="ai"><circle cx="50" cy="50" r="36"/></clipPath></defs><g clip-path="url(#ai)"><g class="ball"><path fill="#8fb4d9" d="M-50-50h200V50H-50z"/><path fill="#ff5a1f" d="M-50 50h200v100H-50z"/><g stroke="#fff" stroke-width="1.3"><path d="M-50 50h200" stroke-width="1.8"/><path d="M41 41h18M36 32h28M41 59h18M36 68h28"/></g></g></g><g stroke="#f4f2ed" stroke-width="1.5">{TICKS}</g><path d="M22 50h17l5 5M78 50H61l-5 5" fill="none" stroke="#111" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="2.6" fill="#111"/></svg>'''

def envelopes():
    """NullPath: one short message leaves as four envelopes of the same size."""
    out = ""
    for i in range(4):
        y, real = 92 + i * 140, i == 2
        edge, fill, ink, soft = ("#ff5a1f", "#ff5a1f", "#120803", "#120803") if real else ("#4a5055", "#1b1e21", "#d9d6ce", "#a6a49d")
        dash = ' stroke-width="5"' if real else ' stroke-width="3" stroke-dasharray="4 10"'
        out += (f'<path d="M430 360C520 360 520 {y + 58} 610 {y + 58}" fill="none" stroke="{edge}"{dash}/>'
                f'<rect x="612" y="{y}" width="520" height="116" rx="12" fill="{fill}" stroke="{edge}" stroke-width="3"/>'
                f'<text x="642" y="{y + 70}" font-size="34" font-weight="760" fill="{ink}">1,024 bytes</text>'
                f'<text x="1102" y="{y + 70}" font-size="30" font-weight="560" text-anchor="end" fill="{soft}">{"real" if real else "decoy"}</text>')
    return ('<svg class="art" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#0d0f11" d="M0 0h1280v720H0z"/><g font-family="Archivo,Arial,sans-serif">'
            '<rect x="150" y="290" width="280" height="140" rx="12" fill="#1b1e21" stroke="#8fb4d9" stroke-width="3"/><text x="290" y="354" font-size="36" font-weight="760" text-anchor="middle" fill="#f4f2ed">Hi Bob</text><text x="290" y="398" font-size="28" text-anchor="middle" fill="#8fb4d9">6 bytes</text>'
            + out + "</g></svg>")


# One photo, one address: search engines match the picture on the page with the one in the data.
PHOTO = "/assets/img/muhammad-abu-zar-qureshi.jpg"
PORTRAIT = {"@type": "ImageObject", "@id": SITE + "/#photo", "url": SITE + PHOTO, "contentUrl": SITE + PHOTO, "width": 460, "height": 460, "caption": NAME}


def portrait(extra=""):
    return f'<img src="{PHOTO}" alt="{attr(NAME)} at the controls of a light aircraft, in uniform" width="460" height="460"{extra}>'


# ---------------------------------------------------------------- shared page shell
PERSON = {
    "@type": "Person", "@id": SITE + "/#person", "name": NAME, "alternateName": ["Muhammad Abuzar Qureshi", "Abu Zar Qureshi"],
    "url": SITE + "/", "image": PORTRAIT, "jobTitle": ["Software Developer", "IT Manager"],
    "description": "Software developer and IT manager in Lahore, Pakistan, working remotely with Hungary.",
    "address": {"@type": "PostalAddress", "addressLocality": "Lahore", "addressCountry": "PK"},
    "worksFor": [{"@type": "Organization", "name": "Kiss Péter Pál E.V."}, {"@type": "Organization", "name": "Siddiqia Rice Mills"}],
    "affiliation": {"@type": "CollegeOrUniversity", "name": "The Superior University"},
    "knowsAbout": ["Software development", "IT management", "Cybersecurity", "AI automation", "Python", "Rust", "API integration", "ERP administration", "ISO/IEC 27001"],
    "hasCredential": [{"@type": "EducationalOccupationalCredential", "name": c[0]} for c in FEATURED[:4]],
    "sameAs": [LI, GH, RG, BLOGSPOT],
}


SHARE = ("/assets/img/share.jpg", 1200, 630, f"{NAME}, software developer, with a portrait at the controls of a light aircraft")
FACE = (PHOTO, 460, 460, NAME)


def attr(t):
    """Text that goes inside an HTML attribute or the title."""
    return html.escape(str(t), quote=False).replace('"', "&quot;")


def previews(pics):
    return "\n".join(f'<meta property="og:image" content="{SITE}{src}">\n<meta property="og:image:width" content="{w}">\n<meta property="og:image:height" content="{h}">\n<meta property="og:image:alt" content="{attr(alt)}">' for src, w, h, alt in pics)


ELSEWHERE_LI = "".join(f'<li><a href="{u}" rel="me noopener">{t}</a></li>' for t, u in ELSEWHERE)


def page(path, title, desc, body, ld=None, index=True, shell=True, pics=(SHARE,), profile=False, article=None):
    kind = (f'<meta property="og:type" content="article">\n<meta property="article:published_time" content="{article["date"]}">\n<meta property="article:author" content="{SITE}/about.html">\n<meta property="article:section" content="{article["topic"]}">' if article else None) or ('<meta property="og:type" content="profile">\n<meta property="profile:first_name" content="Muhammad Abu Zar">\n<meta property="profile:last_name" content="Qureshi">'
            if profile else '<meta property="og:type" content="website">')
    here, title, desc = "/" + path.removesuffix("index.html"), attr(title), attr(desc)
    current = lambda h: "page" if h == here else "true" if (h == "/projects.html" and path.startswith("projects/")) or (h == "/blog/" and path.startswith("blog/")) else ""
    nav = "".join(f'<a href="{h}"' + (f' aria-current="{current(h)}"' if current(h) else "") + f">{t}</a>" for h, t in NAV)
    links = "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in NAV)
    ldjson = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n' if ld else ""
    robots = f'<link rel="canonical" href="{SITE}{here}">\n<meta name="robots" content="max-image-preview:large">' if index else '<meta name="robots" content="noindex">'
    ask = '<button class="ico ask" id="ask" type="button" aria-expanded="false" aria-controls="panel" aria-label="Ask about me">&gt;_<span>Ask about me</span></button>\n' if shell else ""
    panel = f'''<section id="panel" class="term" aria-label="Shell: ask about me" hidden>
<div class="tbar"><span>guest@abuzar: ~</span><button type="button" aria-label="Close">{line("M6 6l12 12M18 6 6 18")}</button></div>
<div class="tout" role="log" tabindex="0" aria-label="Output"><div>Type <b>help</b> for commands, or ask a question in plain English.</div></div>
{shell_input("panel", ("help", "projects", "experience", "contact"))}
</section>
''' if shell else ""
    save(path, f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#08090a">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
{GA_TAG}
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}
<meta name="author" content="{NAME}">
{kind}
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE}{here}">
{previews(pics)}
<meta name="twitter:card" content="{"summary" if pics[0] is FACE else "summary_large_image"}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/img/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="/assets/img/favicon-16.png" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="/assets/img/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
{RSS_LINK}
<link rel="preload" href="/assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
<script src="/assets/theme.js?v={VER}"></script>
<link rel="stylesheet" href="/assets/site.css?v={VER}">
<script src="/assets/facts.js?v={VER}" defer></script>
<script src="/assets/site.js?v={VER}" defer></script>
{ldjson}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
<a class="mark" href="/"><img class="logo" src="/assets/img/logo-96.webp" alt="" width="38" height="38"><span class="who"><span>Muhammad</span> <span>Abu Zar</span> <span>Qureshi</span></span></a>
<nav class="pill" id="nav" aria-label="Main">{nav}</nav>
<div class="tools">
{ask}<button class="ico" id="theme" type="button" aria-label="Switch between dark and light theme"><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/></svg></button>
<button class="ico burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav">{line("M4 8h16M9 16h11")}{line("M6 6l12 12M18 6 6 18")}</button>
</div>
</header>
<main id="main">
{body}
</main>
<footer>
<div class="ft">
<div><a class="mark" href="/"><img class="logo" src="/assets/img/logo-96.webp" alt="" width="38" height="38" loading="lazy"><span>{NAME}</span></a><p>Software developer and IT manager in Lahore, Pakistan, working remotely with Hungary.</p><p>&copy; {TODAY.year} {NAME}</p></div>
<div><h2>Pages</h2><ul>{links}</ul></div>
<div><h2>Elsewhere</h2><ul><li><a href="mailto:{EMAIL}">Email</a></li><li><a href="{LI}" rel="me noopener">LinkedIn</a></li><li><a href="{GH}" rel="me noopener">GitHub</a></li><li><a href="/cv.html">CV</a></li>{ELSEWHERE_LI}</ul></div>
</div>
<svg class="big" viewBox="0 0 1000 178" aria-hidden="true"><text x="500" y="166" text-anchor="middle" font-size="214" textLength="985" lengthAdjust="spacingAndGlyphs">QURESHI</text></svg>
</footer>
{panel}</body>
</html>
''')


def shell_input(uid, keys):
    return ('<div class="keys">' + "".join(f'<button type="button">{k}</button>' for k in keys) + "</div>"
            f'<form class="tin"><label for="sh-{uid}">guest@abuzar:~$</label><input id="sh-{uid}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type a command or a question"></form>')


def hero(title, lead, extra=""):
    return f'<section class="hero page"><canvas aria-hidden="true"></canvas><div class="in"><h1 class="display">{title}</h1><p class="lead">{lead}</p>{extra}</div></section>'


def section(inner, first=False):
    return f'<section class="sec{" tight" if first else ""}"><div class="in">{inner}</div></section>'


def shot(img, alt, extra=""):
    return f'<img src="/assets/img/{img}.webp" alt="{attr(alt)}" width="1280" height="720"{extra}>' if img else envelopes()


def media(name, art):
    """A picture that turns into the project's video when clicked. Without JavaScript it is a link to the video."""
    if name not in VIDEOS:
        return art
    file, secs = VIDEOS[name]
    ver = hashlib.sha1((ROOT / f"assets/video/{file}.mp4").read_bytes()).hexdigest()[:8]  # a new video gets a new address, so browsers don't replay an old copy
    return (f'<div class="media">{art}<a class="play" href="/assets/video/{file}.mp4?v={ver}" data-name="{name}">'
            f'<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>Watch<i class="vh"> the {name} video, no sound,</i> <small>0:{secs}</small></span></a></div>')


def figure(img, alt, caption, extra="", video=""):
    art = media(video, shot(img, alt, extra) if img else f'<div role="img" aria-label="{attr(alt)}">{envelopes()}</div>')
    return f'<figure class="fig">{art}<figcaption>{caption}</figcaption></figure>'


def panels():
    out = ""
    for i, (name, img, text, stack, repo) in enumerate(PROJECTS):
        links = (f'<a href="{LIVE[name]}">Try it</a>' if name in LIVE else "") + f'<a href="{GH}/{repo}" rel="noopener">View {name} on GitHub</a>'
        if name in CASE_OF:
            live = f'<a href="{LIVE[name]}">Try it</a>' if name in LIVE else ""
            links = f'<a href="/projects/{CASE_OF[name]}.html">How {name} works</a>' + live + (f'<a href="{GH}/{repo}" rel="noopener" aria-label="Code for {name} on GitHub">Code</a>' if repo else "")
        art = shot(img, "", ' class="art" loading="lazy"')
        out += (f'<article class="pj{" on" if i == 0 else ""}">{media(name, art)}<button class="open" type="button" aria-label="Show {name}{' and play its video' if name in VIDEOS else ''}"><span>{name}</span></button>'
                f'<div class="info"><h3>{name}</h3><p>{text}</p><p class="stack">{stack}</p><div class="go2">{links}</div></div></article>')
    return f'<div class="panels">{out}</div>'


def chips(items):
    return '<ul class="chips">' + "".join(f"<li>{icon(k)}{t}</li>" for k, t in items) + "</ul>"


def rows(items):
    return '<ul class="rows">' + "".join(f'<li><div><h3>{a}</h3>' + (f'<p class="at">{b}</p>' if b else "") + f"</div><p>{c}</p></li>" for a, b, c in items) + "</ul>"


# ---------------------------------------------------------------- blog helpers
def when(d):
    return datetime.date.fromisoformat(d).strftime("%-d %B %Y" if os.name != "nt" else "%#d %B %Y")


def words(a):
    return len(re.sub(r"<[^>]+>", " ", " ".join(x if isinstance(x, str) else x[1] if x[0] == "h" else x[2] if x[0] == "code" else " ".join(x[1]) for x in a["body"])).split())


def anchor(t):
    return re.sub(r"[^a-z0-9]+", "-", re.sub(r"<[^>]+>", "", t).lower()).strip("-")


def toc(items):
    heads = [x[1] for x in items if not isinstance(x, str) and x[0] == "h"]
    return ('<nav class="toc" aria-labelledby="toc-h"><h2 id="toc-h">On this page</h2><ol>' + "".join(f'<li><a href="#{anchor(h)}">{h}</a></li>' for h in heads) + "</ol></nav>") if len(heads) >= 4 else ""


def body_html(items):
    out = ""
    for x in items:
        if isinstance(x, str):
            out += f"<p>{x}</p>"
        elif x[0] == "h":
            out += f'<h2 id="{anchor(x[1])}">{x[1]}</h2>'
        elif x[0] == "code":
            esc_ = x[2].replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            out += f'<figure class="code"><figcaption>{x[1]}</figcaption><pre tabindex="0"><code>{esc_}</code></pre></figure>'
        else:
            out += '<ul class="dots">' + "".join(f"<li>{li}</li>" for li in x[1]) + "</ul>"
    return out


def mins(a):
    return max(1, round(words(a) / 220))


def post_card(a, level="h3"):
    return (f'<li><a href="/blog/{a["slug"]}.html"><p class="topic">{a["topic"]}</p><{level}>{a["title"]}</{level}></a><p>{a["desc"]}</p>'
            f'<p class="byline"><time datetime="{a["date"]}">{when(a["date"])}</time> &middot; {mins(a)} min read &middot; {a["status"].split(". ")[0].rstrip(".")}</p></li>')


RSS_LINK = f'<link rel="alternate" type="application/rss+xml" title="Blog of {NAME}" href="/blog/feed.xml">'


# ---------------------------------------------------------------- home
available = f'<p class="avail">{AVAILABILITY}</p>' if AVAILABILITY else ""
tabs = "".join(f'<button role="tab" type="button" id="t{i}" aria-controls="c{i}">{n}</button>' for i, (n, _) in enumerate(STACK))
deck = "".join(f'<section class="card" role="tabpanel" id="c{i}" aria-labelledby="t{i}"><h3>{n}</h3>{chips(items)}</section>' for i, (n, items) in enumerate(STACK))
page("index.html", f"{NAME} | Software Developer and IT Manager", f"{NAME} is a software developer and IT manager in Lahore, Pakistan, building backend systems and AI tools for a team in Hungary.", f'''
<section class="hero home"><canvas aria-hidden="true"></canvas><div class="in">
<div><p class="hello">Hello, I'm</p><h1 class="display"><span>Muhammad </span><span>Abu Zar </span><span><em class="hi">Qureshi</em></span></h1>
<p class="role">{ROLE}</p>
<p class="lead">I build backend systems and AI tools, including software for Hungarian law, with a background in security and IT management.</p>
{available}<div class="btns"><a class="btn go" href="/projects.html">View projects</a><a class="btn" href="/contact.html">Get in touch</a><a class="btn" href="/cv.html">CV</a></div></div>
<div class="shot">{portrait(' fetchpriority="high"')}{INSTRUMENT}<span class="place">Lahore, Pakistan</span></div>
</div></section>
''' + section(f'<h2>Things I\'ve <em class="hi">built</em></h2><p class="lead">Ten projects, from an HR system to an aircraft network lab and a YouTube channel that runs itself. Play the video to see each one working.</p>{panels()}') + '''
''' + section(f'<h2>More from <em class="hi">{NAME}</em></h2><ul class="namelinks">' + "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in [("/projects.html", f"Projects by {NAME}"), ("/blog/", f"Blog by {NAME}"), ("/certificates.html", f"Certificates of {NAME}"), ("/experience.html", f"Work experience of {NAME}"), ("/contact.html", f"Contact {NAME}")]) + '</ul>') + '''
''' + section('<div class="bloghead"><h2>Latest from the <em class="hi">blog</em></h2><a class="btn" href="/blog/">All posts</a></div><p class="lead">What I learn about cybersecurity, AI and software development while building these projects.</p><ul class="posts cards">' + "".join(post_card(a) for a in ARTICLES[:3]) + '</ul>') + '''
<section class="sec route"><div class="in"><div><h2>Lahore to <em class="hi">Hungary and the USA</em></h2><p class="lead">I live in Lahore and work remotely with both. Hungary shares a good part of my working day, and my evening is morning on the US East Coast.</p>
<dl class="clocks"><div><dt>Lahore</dt><dd data-tz="Asia/Karachi">UTC+5</dd></div><div><dt>Budapest</dt><dd data-tz="Europe/Budapest">UTC+1</dd></div><div><dt>US East Coast</dt><dd data-tz="America/New_York">UTC-5</dd></div></dl></div>
<canvas id="globe" role="img" aria-label="Globe showing routes from Lahore to Budapest and to the USA"></canvas></div></section>
''' + f'<section class="sec"><div class="in deckwrap"><div><h2>Tech <em class="hi">stack</em></h2><div class="tabs" role="tablist" aria-label="Technology groups">{tabs}</div><div class="btns"><a class="btn" href="/skills.html">Where I\'ve used them</a></div></div><div class="deck">{deck}</div></div></section>',
     ld={"@context": "https://schema.org", "@graph": [{"@type": "WebSite", "@id": SITE + "/#website", "url": SITE + "/", "name": NAME, "inLanguage": "en"}, {"@type": "ProfilePage", "url": SITE + "/", "dateModified": str(TODAY), "primaryImageOfPage": {"@id": SITE + "/#photo"}, "mainEntity": {"@id": SITE + "/#person"}}, PERSON]}, pics=(SHARE, FACE), profile=True)

def publications():
    items = []
    for title, doi, project in PAPERS:
        about = f'About <a href="/projects/{CASE_OF[project]}.html">{project}</a>. ' if project in CASE_OF else "About running NullPath and IFF-Sentinel in the browser. "
        items.append((f'<a href="https://doi.org/{doi}" rel="noopener">{title}</a>', "Technical report, Zenodo, December 2026",
                      f'{about}Not peer reviewed. CC BY 4.0. DOI: <a href="https://doi.org/{doi}" rel="noopener">{doi}</a>'))
    return rows(items)


PAPERS_LD = {"@context": "https://schema.org", "@graph": [{"@type": "Report", "name": t, "url": f"https://doi.org/{d}", "identifier": f"https://doi.org/{d}",
             "author": {"@id": SITE + "/#person"}, "datePublished": "2026-12", "publisher": {"@type": "Organization", "name": "Zenodo"},
             "license": "https://creativecommons.org/licenses/by/4.0/", "inLanguage": "en"} for t, d, _ in PAPERS]}


# ---------------------------------------------------------------- projects
page("projects.html", f"Projects | {NAME}", f"Ten projects by {NAME}: an HR system, an aircraft network lab, Rust security tools, AI assistants, a search engine and a YouTube channel.",
     hero('My <em class="hi">projects</em>', "An HR system, an aircraft network lab, security tools, AI assistants and a search engine. The code for six of them is on GitHub, and four run in your browser.")
     + section(f'<h2>Main <em class="hi">projects</em></h2>{panels()}', True)
     + section(f'<h2>Research <em class="hi">publications</em></h2><p class="lead">Five technical reports on my own software, published on Zenodo with a DOI and an open CC BY 4.0 licence. They are not peer-reviewed journal papers. The scripts and raw data behind every number are in the <a href="{PAPERS_REPO}" rel="noopener">research-papers repository</a> on GitHub.</p>{publications()}', True)
     + section(f'<h2>Work for <em class="hi">companies</em></h2><p class="lead">This code is private, so here is what each job covers.</p>{rows(COMPANY_WORK)}', True)
     + section(f'<h2>Private <em class="hi">automation</em></h2>{rows(PRIVATE_WORK)}', True), ld=PAPERS_LD)

# ---------------------------------------------------------------- one page per main project
def prose(items):
    return "".join(f"<p>{p}</p>" for p in items)


def table(head, body):
    return ('<table class="tbl"><thead><tr>' + "".join(f'<th scope="col">{h}</th>' for h in head) + "</tr></thead><tbody>"
            + "".join(f'<tr><th scope="row">{r[0]}</th>' + "".join(f"<td>{x}</td>" for x in r[1:]) + "</tr>" for r in body) + "</tbody></table>")


for i, (key, c) in enumerate(CASES.items()):
    name, repo, url = c["name"], next(r for n, *_, r in PROJECTS if n == c["name"]), f"/projects/{key}.html"
    code = f'<a class="btn go" href="{GH}/{repo}" rel="noopener">View the code</a>' if repo else ""
    if name in LIVE:
        code = f'<a class="btn go" href="{LIVE[name]}">Try it in your browser</a>' + code
    code += "".join(f'<a class="btn{" go" if not code and not k else ""}" href="{u}" rel="noopener">{t}</a>' for k, (t, u) in enumerate(c.get("links", [])))
    flow = ('<ol class="flow" aria-label="How a video is made">' + "".join(f"<li><b>{a}</b><span>{b}</span></li>" for a, b in c["flow"]) + "</ol>") if "flow" in c else ""
    nxt = list(CASES)[(i + 1) % len(CASES)]
    facts = "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in c["facts"])
    steps = "".join(f"<li>{s}</li>" for s in c["steps"])
    limits = "".join(f"<li>{s}</li>" for s in c["limits"])
    proof = prose(c["result"]) + (table(*c["table"]) if "table" in c else "") + (figure(*c["after"], ' loading="lazy"') if "after" in c else "")
    desc = c.get("meta") or next(d for d in (f'{name}, a project by {NAME}. {c["lead"]}', c["lead"]) if len(d) <= 160)
    img, alt = c["figure"][:2]
    pics = ((f"/assets/img/{img}.webp", 1280, 720, alt),) if img else (SHARE,)
    page(f"projects/{key}.html", f"{name} | {NAME}", desc,
         hero(name, c["lead"], f'<div class="btns">{code}<a class="btn" href="/projects.html">All projects</a></div>')
         + section(figure(*c["figure"], ' fetchpriority="high"', name) + f'<dl class="facts">{facts}</dl>', True)
         + section(f'''<div class="case"><h2>The <em class="hi">problem</em></h2><div><p>{c["problem"]}</p></div>
<h2>How it <em class="hi">works</em></h2><div>{flow}<ol class="steps">{steps}</ol></div>
<h2>How it's <em class="hi">tested</em></h2><div>{proof}</div>
<h2>What it <em class="hi">can't do</em></h2><ul class="dots">{limits}</ul></div>
<div class="btns"><a class="btn" href="/projects/{nxt}.html">Next: {CASES[nxt]["name"]}</a></div>''', True),
         ld={"@context": "https://schema.org", "@graph": [
             {"@type": "SoftwareSourceCode", **({"codeRepository": f"{GH}/{repo}"} if repo else {}), "name": name, "description": c["lead"], "url": SITE + url, "image": SITE + pics[0][0], "author": {"@type": "Person", "@id": SITE + "/#person", "name": NAME}},
             {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Projects", "item": SITE + "/projects.html"}, {"@type": "ListItem", "position": 2, "name": name, "item": SITE + url}]}]}, pics=pics)

# ---------------------------------------------------------------- blog
for i, a in enumerate(ARTICLES):
    url, (img, alt) = f"/blog/{a['slug']}.html", a.get("image", (None, None))
    proj, proj_url = a["project"]
    repo = next((r for n, *_, r in PROJECTS if n == proj and r), None)
    related = f'<a href="{proj_url}">{proj}</a>' + (f' &middot; <a href="{GH}/{repo}" rel="noopener">code on GitHub</a>' if repo else "")
    fig = f'<figure class="fig">{shot(img, alt, chr(32) + "fetchpriority=" + chr(34) + "high" + chr(34))}</figure>' if img else ""
    pics = ((f"/assets/img/{img}.webp", 1280, 720, alt),) if img else (SHARE,)
    newer, older = ARTICLES[i - 1] if i else None, ARTICLES[i + 1] if i + 1 < len(ARTICLES) else None
    nav = '<nav class="postnav" aria-label="More posts">' + (f'<a href="/blog/{newer["slug"]}.html"><span>Newer</span>{newer["title"]}</a>' if newer else "<span></span>") + (f'<a href="/blog/{older["slug"]}.html"><span>Older</span>{older["title"]}</a>' if older else "") + "</nav>"
    tags = '<ul class="tags">' + "".join(f"<li>{t}</li>" for t in [a["topic"], *a["tags"]]) + "</ul>"
    head = a.get("seo_title") or a["title"]
    page(f"blog/{a['slug']}.html", next(t for t in (f"{head} | {NAME}", f"{head} | Abu Zar Qureshi", head) if len(t) <= 60 or t == head), a.get("meta") or a["desc"],
         f'<article class="post"><header class="hero page"><canvas aria-hidden="true"></canvas><div class="in"><p class="hello"><a href="/blog/">Blog</a> &middot; {a["topic"]}</p><h1 class="display">{a["title"]}</h1>'
         f'<p class="byline">By <a href="/about.html" rel="author">{NAME}</a> &middot; <time datetime="{a["date"]}">{when(a["date"])}</time> &middot; {mins(a)} min read</p><p class="status"><b>Status:</b> {a["status"]}</p></div></header>'
         + section(f'{fig}<div class="prose">{toc(a["body"])}{body_html(a["body"])}'
                   f'<p class="related"><b>Related:</b> {related}</p>'
                   f'<aside class="about-post" aria-label="About the author"><img src="/assets/img/muhammad-abu-zar-qureshi.jpg" alt="{NAME}" width="72" height="72" loading="lazy"><div><p class="who"><a href="/about.html" rel="author">{NAME}</a></p><p>Software Developer / IT Manager, Lahore, Pakistan</p>'
                   f'<p class="social"><a href="{LI}" rel="me noopener">{icon("linkedin")}LinkedIn</a><a href="{GH}" rel="me noopener">{icon("github")}GitHub</a></p></div></aside>{tags}</div>{nav}', True) + "</article>",
         ld={"@context": "https://schema.org", "@graph": [
             {"@type": "BlogPosting", "headline": a["title"], "description": a["desc"], "url": SITE + url, "mainEntityOfPage": SITE + url,
              "datePublished": a["date"], "dateModified": a["date"], "image": SITE + pics[0][0], "inLanguage": "en",
              "articleSection": a["topic"], "keywords": ", ".join([a["topic"], *a["tags"]]), "wordCount": words(a),
              "author": {"@type": "Person", "@id": SITE + "/#person", "name": NAME, "url": SITE + "/", "jobTitle": "Software Developer and IT Manager", "sameAs": [LI, GH, RG, BLOGSPOT]},
              "publisher": {"@type": "Person", "@id": SITE + "/#person", "name": NAME},
              "isPartOf": {"@type": "Blog", "@id": SITE + "/blog/#blog"}},
             {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Blog", "item": SITE + "/blog/"}, {"@type": "ListItem", "position": 2, "name": a["title"], "item": SITE + url}]}]},
         pics=pics, article=a)

groups = "".join(f'<section class="topic-group" aria-labelledby="t-{k}"><h2 id="t-{k}">{t}</h2><ul class="posts cards">' + "".join(post_card(a) for a in ARTICLES if a["topic"] == t) + "</ul></section>"
                 for k, t in enumerate(TOPICS) if any(a["topic"] == t for a in ARTICLES))
page("blog/index.html", f"Blog | {NAME}", f"Blog of {NAME}: what I learn about cybersecurity, AI and software development, from building real projects.",
     hero('My <em class="hi">blog</em>', "What I learn about cybersecurity, AI and software development while building real projects. Every post comes from my own work and says what is built and what is still in progress.",
          '<div class="btns"><a class="btn" href="/blog/feed.xml">RSS feed</a></div>')
     + section(f'<div class="blog"><nav class="topics" aria-label="Topics">' + "".join(f'<a href="#t-{k}">{t}</a>' for k, t in enumerate(TOPICS)) + f"</nav>{groups}</div>", True),
     ld={"@context": "https://schema.org", "@type": "Blog", "@id": SITE + "/blog/#blog", "name": f"Blog of {NAME}", "url": SITE + "/blog/", "inLanguage": "en",
         "author": {"@type": "Person", "@id": SITE + "/#person", "name": NAME},
         "blogPost": [{"@type": "BlogPosting", "headline": a["title"], "url": f"{SITE}/blog/{a['slug']}.html", "datePublished": a["date"]} for a in ARTICLES]})

# RSS, so readers and other sites can follow new posts
def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


rfc = lambda d: datetime.date.fromisoformat(d).strftime("%a, %d %b %Y 09:00:00 +0500")
save("blog/feed.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
     f"<title>Blog of {NAME}</title><link>{SITE}/blog/</link><description>Cybersecurity, AI and software development, from building real projects.</description><language>en</language>"
     f'<atom:link href="{SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>'
     + "".join(f"<item><title>{esc(a['title'])}</title><link>{SITE}/blog/{a['slug']}.html</link><guid>{SITE}/blog/{a['slug']}.html</guid><pubDate>{rfc(a['date'])}</pubDate><category>{a['topic']}</category><description>{esc(a['desc'])}</description></item>" for a in ARTICLES)
     + "</channel></rss>\n")

# The first post was published under /writing/. Those addresses now point to the blog.
def moved(path, to):
    save(path, f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Moved to {SITE}{to}</title><meta name="robots" content="noindex"><link rel="canonical" href="{SITE}{to}"><meta http-equiv="refresh" content="0; url={to}"></head><body><p>This page moved to <a href="{to}">{SITE}{to}</a>.</p></body></html>\n')


moved("writing.html", "/blog/")
moved("blog.html", "/blog/")
moved("writing/packet-tracer-for-aircraft.html", "/blog/packet-tracer-for-aircraft.html")

# ---------------------------------------------------------------- certificates
CERT_SIZE = {"freecodecamp-ml": (760, 510), "google-cybersecurity": (760, 587), "iso27001": (491, 347), "learnkarts": (484, 374), "alison-drones": (760, 537)}


def cert_img(im, alt):
    w, h = CERT_SIZE[im]
    return f'<img src="/assets/img/certs/{im}.webp" alt="{attr(alt)}" width="{w}" height="{h}" decoding="async">'


fan = "".join(f'<article class="cert"><div class="pic{" logo" if lg else ""}">{cert_img(im, al)}</div><div class="tx"><h3>{t}</h3><p>{i}</p><p>{d}</p><a href="{l}" rel="noopener" aria-label="Verify certificate: {t}">Verify certificate</a></div></article>' for t, i, d, l, im, lg, al in (FEATURED[k] for k in (3, 1, 0, 2, 4)))  # ISO 27001 in the middle
more = "".join(f'<li><img src="/assets/img/certs/{im}.webp" alt="" width="46" height="46" loading="lazy"><div><b>{t}</b><span>{d}</span></div></li>' for t, d, im, *_ in MORE_CERTS)
page("certificates.html", f"Certificates | {NAME}", f"Certificates of {NAME}: ISO/IEC 27001:2022 Lead Auditor, Google Cybersecurity, Machine Learning with Python and more, each one verifiable.",
     hero('My <em class="hi">certificates</em>', f"{CERT_WORD} certificates in security, programming and management. These five link straight to the issuer, so you can check them.") + f'''
<section aria-labelledby="verify"><h2 class="vh" id="verify">Certificates you can verify</h2><div class="fan" tabindex="0" role="group" aria-label="Certificates, scroll sideways">{fan}</div>
<div class="arrows"><button class="ico" type="button" data-d="-1" aria-label="Previous certificate">{line("M15 5l-7 7 7 7")}</button><button class="ico" type="button" data-d="1" aria-label="Next certificate">{line("M9 5l7 7-7 7")}</button></div></section>
''' + section(f'<h2>Also <em class="hi">completed</em></h2><ul class="more">{more}</ul><div class="btns"><a class="btn" href="{CERTS_LI}" rel="noopener">See all on LinkedIn</a></div>'))

# ---------------------------------------------------------------- experience
NOW = (TODAY.year - 2022) * 12 + TODAY.month - 8  # the month after this one, counting from Oct 2022 = 1
bars = ""
for t, _, _, s, e, now, _ in JOBS:
    if s is None:
        continue
    e = e or NOW
    inside = e - s > 20
    bars += f'<li class="{"now" if now else ""}">' + ("" if inside else f'<b style="grid-column:1/{s}">{t}</b>') + f'<span style="grid-column:{s}/{e}">{t if inside else ""}</span></li>'
years = "".join(f'<span style="grid-column:{max(1, (y - 2022) * 12 - 8)}/{min(NOW, (y - 2022) * 12 + 4)}">{y}</span>' for y in range(2022, TODAY.year + 1))
logbook = f'''<div class="log" aria-hidden="true" style="--m:{NOW - 1}"><ol>{bars}<li class="side"><span style="grid-column:1/{NOW}">Avionics engineering, The Superior University</span></li></ol><div class="years">{years}</div></div>'''
jobs = "".join(f'<article class="job{" now" if c else ""}" style="--i:{i}"><div><span class="when">{d}</span><h3>{t}</h3><p class="who">{o}</p></div><ul class="dots">{"".join(f"<li>{p}</li>" for p in pts)}</ul></article>' for i, (t, o, d, _, _, c, pts) in enumerate(JOBS))
page("experience.html", f"Experience | {NAME}", f"Experience of {NAME}: software developer for Kiss Péter Pál E.V., Hungary, IT Manager at Siddiqia Rice Mills, and roles at IGET Solutions.",
     hero('My <em class="hi">experience</em>', "From running operations to running IT, and now building software. Several of these roles overlapped.", logbook)
     + section(f'<h2>Role by <em class="hi">role</em></h2><div class="jobs">{jobs}</div>', True)
     + section(f'<h2>My <em class="hi">education</em></h2>{rows([(a, b, c) for a, b, c in EDUCATION])}<div class="btns"><a class="btn go" href="/cv.html">View CV</a></div>', True))

# ---------------------------------------------------------------- skills
page("skills.html", f"Skills | {NAME}", f"Skills of {NAME}, with where each one was used: Python, Rust, Node.js, React, AI tools, ERP, networks and security.",
     hero('My <em class="hi">skills</em>', "What I work with, and where I've used it.")
     + section('<h2>Where I\'ve <em class="hi">used them</em></h2>' + rows([(a, "", b) for a, b in USED]), True)
     + section('<h2>Tools by <em class="hi">group</em></h2>' + "".join(f'<h3 class="grp">{n}</h3>{chips(i)}' for n, i in STACK) + '<div class="btns"><a class="btn go" href="/projects.html">View projects</a><a class="btn" href="/certificates.html">Certificates</a></div>', True))

# ---------------------------------------------------------------- about
page("about.html", f"About {NAME}", f"About {NAME}, a software developer and IT manager in Lahore, Pakistan, who studies avionics and works remotely with Hungary.",
     hero('About <em class="hi">me</em>', "Software, IT and aircraft electronics, all from Lahore.") + f'''
<section class="sec tight"><div class="in bio"><figure>{portrait()}<figcaption><b>{NAME}</b>Software developer and IT manager, Lahore</figcaption></figure><div class="term">
<div class="tbar"><span>guest@abuzar: ~</span></div>
<div class="tout" role="log" tabindex="0" aria-label="Output"><div class="cmd">man abuzar</div><dl>{"".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in MAN)}</dl></div>
{shell_input("about", ("help", "projects", "experience", "skills", "contact", "cv"))}
</div></div></section>
''' + section(f'<h2>Quick <em class="hi">answers</em></h2><div class="faq">{"".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in FAQ)}</div>', True),
     ld={"@context": "https://schema.org", "@graph": [{"@type": "ProfilePage", "url": SITE + "/about.html", "primaryImageOfPage": {"@id": SITE + "/#photo"}, "mainEntity": PERSON},
         {"@type": "FAQPage", "url": SITE + "/about.html", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}]}, shell=False, pics=(FACE, SHARE), profile=True)  # this page already has the shell

# ---------------------------------------------------------------- contact and 404
page("contact.html", f"Contact {NAME}", f"Contact {NAME}, software developer and IT manager in Lahore, Pakistan, by email or through LinkedIn and GitHub.",
     hero('Let\'s <em class="hi">talk</em>', "About a project, a role, or something broken that needs fixing. Send an email or a LinkedIn message.", available) + f'''
<section class="sec tight"><div class="in reach"><a class="go" href="mailto:{EMAIL}"><span>{EMAIL}</span><b>Email</b></a><a href="{LI}" rel="me noopener"><span>Send me a message</span><b>LinkedIn</b></a><a href="{GH}" rel="me noopener"><span>Read my code</span><b>GitHub</b></a></div></section>''')
page("404.html", f"Page not found | {NAME}", "This page does not exist.", hero('Off <em class="hi">course</em>', "There is no page at this address.", '<div class="btns"><a class="btn go" href="/">Go to the home page</a></div>'), index=False)

# ---------------------------------------------------------------- CV (standalone, made to print on A4)
cv_jobs = "".join(f'<div class="j"><h3>{t}</h3><p class="o">{o} | <b>{d}</b></p><ul>{"".join(f"<li>{p}</li>" for p in pts)}</ul></div>' for t, o, d, _, _, _, pts in JOBS)
cv_projects = "".join(f'<div class="j"><h3><a href="{f'{GH}/{r}' if r else f'{SITE}/projects/{CASE_OF[n]}.html'}">{n}</a></h3><p class="o">{s}</p><p>{d}</p></div>' for n, _, d, s, r in PROJECTS[:3])
cv_projects += f'<p><strong>Also:</strong> a CRM for a repair company (Python, React), PackFocus-Bot (Node.js), Jarvis (Python, React), NullPath (Rust), Achivex Search (JavaScript) and Past AI Frame, an automated YouTube channel in English and Urdu (Python, GitHub Actions, Gemini)</p>'
cv_projects += "".join(f"<p><strong>{a}:</strong> {c}</p>" for a, _, c in (COMPANY_WORK[2], *PRIVATE_WORK))
cv_edu = "".join(f'<div class="j"><h3>{a}</h3><p class="o">{b} | <b>{c}</b></p></div>' for a, b, c in EDUCATION)
cv_certs = "".join(f'<li><a href="{l}">{t}</a>, {i}, {d}</li>' for t, i, d, l, *_ in FEATURED[:4]) + f'<li>Ethical Hacking Essentials, EC-Council, Jun 2024</li><li><a href="{CERTS_LI}">All {CERT_COUNT} certificates on LinkedIn</a></li>'
cv_skills = "".join(f"<p><strong>{n}:</strong> {', '.join(t for _, t in items)}</p>" for n, items in STACK) + "<p><strong>{}:</strong> {}</p>".format(*CV_SKILLS)
save("cv.html", f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
{GA_TAG}
<title>CV | {NAME}</title><meta name="description" content="CV of {NAME}, software developer and IT manager in Lahore, Pakistan.">
<link rel="canonical" href="{SITE}/cv.html"><link rel="icon" href="/favicon.ico" sizes="any">
<meta property="og:type" content="website"><meta property="og:title" content="CV | {NAME}"><meta property="og:description" content="CV of {NAME}, software developer and IT manager in Lahore, Pakistan."><meta property="og:url" content="{SITE}/cv.html"><meta property="og:image" content="{SITE}/assets/img/share.jpg">
<link rel="stylesheet" href="/assets/cv.css"></head>
<body><nav class="bar" aria-label="CV"><a href="/">Back to the site</a><a class="go" href="/assets/Muhammad-Abu-Zar-Qureshi-CV.pdf" download>Download PDF</a></nav>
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
urls = [h for h, _ in NAV] + [f"/projects/{k}.html" for k in CASES] + [f"/blog/{a['slug']}.html" for a in ARTICLES] + list(LIVE.values()) + ["/cv.html"]
save("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls) + "</urlset>\n")

# The try-it pages are written by hand. Their shared files get a version too, so browsers never keep an old copy.
TRY = [ROOT / u.strip("/") / "index.html" for u in LIVE.values()]
for f in TRY:
    t = f.read_text(encoding="utf-8")
    for shared in ("theme.js", "try.css"):
        v = hashlib.sha1((ROOT / "assets" / shared).read_bytes()).hexdigest()[:8]
        t = re.sub(rf'/assets/{re.escape(shared)}(\?v=\w+)?"', f'/assets/{shared}?v={v}"', t)
    if GA_ID not in t:
        def with_ga(m):
            csp = m.group(1)
            csp = re.sub(r"script-src ([^;]*)", lambda s: f"script-src {s.group(1)} {GA_SCRIPT}", csp) if "script-src" in csp else csp.replace("default-src 'self';", f"default-src 'self'; script-src 'self' {GA_SCRIPT};")
            csp = re.sub(r"connect-src ([^;]*)", lambda s: f"connect-src {s.group(1)} {GA_CONNECT}", csp) if "connect-src" in csp else csp.replace(f"{GA_SCRIPT};", f"{GA_SCRIPT}; connect-src 'self' {GA_CONNECT};", 1)
            return f'<meta http-equiv="Content-Security-Policy" content="{csp}">\n{GA_TAG}'
        t, n = re.subn(r'<meta http-equiv="Content-Security-Policy" content="([^"]*)">', with_ga, t, count=1)
        assert n == 1, f"{f}: no CSP meta tag"
    f.write_text(t, encoding="utf-8", newline="\n")

problems = []
for f in [*ROOT.glob("*.html"), *ROOT.glob("projects/*.html"), *ROOT.glob("blog/*.html"), *TRY]:
    if f.name.startswith("google"):  # Search Console's verification file is one line on purpose
        continue
    t = f.read_text(encoding="utf-8")
    if not t.rstrip().endswith("</html>"):
        problems.append(f"{f.relative_to(ROOT).as_posix()}: cut off, no closing </html>")
    for u in set(re.findall(r'(?:href|src)="(?![a-z]+:)([^"#?]+)', t)) | {u.replace(SITE, "") for u in re.findall(r'content="(' + SITE + r'/assets[^"]+)"', t)}:
        target = ROOT / u.lstrip("/") if u.startswith("/") else f.parent / u  # a link without a leading / is relative to the page
        if not (target / "index.html" if u.endswith("/") or target.is_dir() else target).exists():
            problems.append(f"{f.relative_to(ROOT).as_posix()}: missing file {u}")
print("\n".join(sorted(problems)) or "All pages built and checked.")
raise SystemExit(bool(problems))
