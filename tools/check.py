"""Opens every page in a browser and checks it. Run: python tools/check.py
Needs: pip install playwright, then: playwright install chromium
Accessibility rules run too if axe is there: npm install --no-save axe-core"""
import functools, http.server, pathlib, re, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
TRY = ["/cybersim/", "/iff-sentinel/", "/nullpath/", "/achivex/"]  # the try-it pages, written by hand
PAGES = ["/" + p.relative_to(ROOT).as_posix() for p in [*ROOT.glob("*.html"), *ROOT.glob("projects/*.html"), *ROOT.glob("blog/*.html")] if not p.name.startswith("google")] + TRY
AXE = ROOT / "node_modules/axe-core/axe.min.js"
problems = []

CUT_OFF = """() => [...document.querySelectorAll('h1,h1 em,h2,h3,p,a,button,dd,td,img')].filter(e => {
  const r = e.getBoundingClientRect();
  return r.width && r.height && !e.closest('.fan,.vh,.skip,.tout') && getComputedStyle(e).visibility === 'visible' && (r.right > innerWidth + 1 || r.left < -1);
}).map(e => e.tagName + ' ' + e.textContent.trim().slice(0, 30))"""
STRETCHED = """() => [...document.images].filter(i => i.naturalWidth && i.clientWidth && getComputedStyle(i).objectFit === 'fill'
  && Math.abs(i.clientWidth / i.clientHeight - i.naturalWidth / i.naturalHeight) > .03).map(i => i.src.split('/').pop())"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def expect(ok, text):
    if not ok:
        problems.append(text)


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}"

with sync_playwright() as p:
    browser = p.chromium.launch()
    # Google Analytics gets an empty answer here, so checks work offline and are never counted as visits.
    GOOGLE = re.compile(r"https://([a-z0-9-]+\.)*(googletagmanager|google-analytics|analytics\.google)\.com/")
    new_context = browser.new_context
    def quiet_context(**options):
        ctx = new_context(**options)
        ctx.route(GOOGLE, lambda r: r.fulfill(status=200, content_type="text/javascript", body="") if "/gtag/js" in r.request.url else r.fulfill(status=204))
        return ctx
    browser.new_context = quiet_context

    # Every page, narrow to wide, in both themes
    for width in (320, 390, 768, 1024, 1440):
        for scheme in ("dark", "light"):
            ctx = browser.new_context(viewport={"width": width, "height": 800}, color_scheme=scheme, bypass_csp=True, reduced_motion="reduce")
            for url in PAGES:
                tab, where = ctx.new_page(), f"{url} at {width}px, {scheme}"
                tab.on("pageerror", lambda e, w=where: problems.append(f"{w}: script error: {e}"))
                tab.on("console", lambda m, w=where: m.type == "error" and problems.append(f"{w}: {m.text}"))
                tab.goto(BASE + url, wait_until="networkidle")
                tab.evaluate("[...document.images].forEach(i => { i.loading = 'eager'; })")
                tab.wait_for_function("[...document.images].every(i => i.complete)")
                expect(tab.evaluate("[...document.images].every(i => i.naturalWidth)"), f"{where}: an image is missing")
                expect(tab.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{where}: scrolls sideways")
                for x in tab.evaluate(CUT_OFF):
                    expect(False, f"{where}: cut off: {x}")
                for x in tab.evaluate(STRETCHED):
                    expect(False, f"{where}: stretched image: {x}")
                if AXE.exists() and width in (390, 1440):
                    tab.evaluate(AXE.read_text(encoding="utf-8"))
                    for v in tab.evaluate("axe.run().then(r => r.violations.map(v => v.id + ': ' + v.nodes[0].html.slice(0, 90)))"):
                        expect(False, f"{where}: axe {v}")
                tab.close()
            ctx.close()

    # Mobile menu: focus goes in, stays out of the page behind, and comes back
    tab = browser.new_page(viewport={"width": 390, "height": 844})
    tab.goto(BASE)
    tab.click(".burger")
    inside = []
    for _ in range(9):
        inside.append(tab.evaluate("!!document.activeElement.closest('.top, body > .skip') || document.activeElement === document.body"))
        tab.keyboard.press("Tab")
    expect(all(inside), "menu: Tab reaches the page behind the open menu")
    expect(tab.get_attribute(".burger", "aria-label") == "Close menu", "menu: the button does not say Close menu")
    tab.keyboard.press("Escape")
    expect(tab.evaluate("document.activeElement.classList.contains('burger') && !document.querySelector('main').inert"), "menu: Escape does not close it")

    # The shell answers the questions people ask
    tab.click("#ask")
    for question, part in {"are you open to work": "Email me at", "what is nullpath": "hides message sizes", "tell me about jarvis": "personal AI assistant",
                           "where have you worked": "Current roles", "is the code open source": "Public projects", "certificates": "certificates page"}.items():
        tab.fill("#panel input", question)
        tab.keyboard.press("Enter")
        reply = tab.evaluate("(() => { let e = [...document.querySelectorAll('#panel .cmd')].pop(), s = ''; while ((e = e.nextElementSibling)) s += e.textContent + ' '; return s; })()")
        expect(part in reply, f"shell: '{question}' answered: {reply[:80]}")
    tab.keyboard.press("Escape")
    expect(tab.evaluate("document.querySelector('#panel').hidden && document.activeElement.id === 'ask'"), "shell: Escape does not close it")

    # A click on any project opens it and plays its video, one at a time
    tab = browser.new_page(viewport={"width": 1440, "height": 900})
    tab.goto(BASE + "/projects.html")
    tab.locator(".panels").scroll_into_view_if_needed()
    tab.evaluate("document.querySelector('.panels').scrollIntoView({block: 'center', behavior: 'instant'})")
    names = tab.evaluate("[...document.querySelectorAll('.pj h3')].map(h => h.textContent)")
    for i, name in enumerate(names):
        box = tab.locator(".pj").nth(i).bounding_box()
        tab.mouse.move(box["x"] + 30, box["y"] + box["height"] - 200)  # hover first, as a person does
        tab.wait_for_timeout(200)
        tab.mouse.click(box["x"] + 30, box["y"] + box["height"] - 200)
        tab.wait_for_timeout(900)
        state = tab.evaluate("[...document.querySelectorAll('.pj')].map(p => { const v = p.querySelector('video'); return [p.classList.contains('on'), !!v, v ? v.error ? 'error' : v.videoWidth : 0]; })")
        has_video = tab.locator(".pj").nth(i).locator(".play").count() > 0
        if has_video:
            expect(state[i][0] and state[i][1] and state[i][2] != "error", f"video: clicking {name} gives {state[i]}")
            expect(sum(s[1] for s in state) == 1, f"video: more than one player after clicking {name}")
        else:  # a project without a video just opens
            expect(state[i][0] and sum(s[1] for s in state) == 0, f"video: clicking {name} gives {state[i]}")
    expect(tab.evaluate("(() => { document.querySelector('video').dispatchEvent(new Event('ended')); return !document.querySelector('video') && ![...document.querySelectorAll('.play')].some(a => a.hidden); })()"), "video: the picture does not come back at the end")

    # The background comes to rest by itself
    tab.goto(BASE + "/contact.html")
    tab.wait_for_timeout(6500)
    frame = "document.querySelector('.hero > canvas').toDataURL()"
    first = tab.evaluate(frame)
    tab.wait_for_timeout(500)
    expect(first == tab.evaluate(frame), "background: still moving after 6 seconds")

    # A saved theme wins over the device's
    ctx = browser.new_context(color_scheme="light")
    tab = ctx.new_page()
    tab.goto(BASE)
    expect(tab.evaluate("document.documentElement.dataset.theme") == "light", "theme: the device's light theme is ignored")
    tab.click("#theme")
    tab.reload()
    expect(tab.evaluate("document.documentElement.dataset.theme") is None, "theme: the saved choice is forgotten")
    browser.close()

server.shutdown()
print("\n".join(dict.fromkeys(problems)) or f"{len(PAGES)} pages checked{'' if AXE.exists() else ' (without axe)'}. No problems.")
raise SystemExit(bool(problems))
