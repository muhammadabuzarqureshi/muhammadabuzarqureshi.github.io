"""Prints cv.html to the PDF that the site offers. Run after tools/build.py: python tools/cv_pdf.py
Needs: pip install playwright, then: playwright install chromium"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch()
    tab = browser.new_page()
    tab.goto(f"http://127.0.0.1:{server.server_address[1]}/cv.html", wait_until="networkidle")
    tab.evaluate("document.fonts.ready")
    tab.pdf(path=str(ROOT / "assets/Muhammad-Abu-Zar-Qureshi-CV.pdf"), prefer_css_page_size=True, print_background=True, tagged=True)
    browser.close()
server.shutdown()
