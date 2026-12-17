# muhammadabuzarqureshi.github.io

Personal website of Muhammad Abu Zar Qureshi, software developer and IT manager in Lahore, Pakistan.

Live site: https://muhammadabuzarqureshi.github.io/

## Editing

The HTML pages are generated, so don't edit them by hand. Change the text in `tools/content.py`, then run:

```
python tools/build.py
```

It needs Python 3 and nothing else. Run it at the start of each month too: the experience chart ends at the month of the last build, and expired certificates drop off. It reports any page that is cut off or links to a missing file. Page layouts are in `tools/build.py`, styles in `assets/site.css` and scripts in `assets/site.js`. The shell on the About page and behind "Ask" prints facts from `tools/content.py`; its commands and plain-English answers are in `assets/site.js`.

Set `AVAILABILITY` in `tools/content.py` to show a line about the work you want on the Home and Contact pages.

## Checks

```
pip install playwright
playwright install chromium
npm install --no-save axe-core
python tools/check.py
```

This opens every page at five widths in both themes and looks for cut-off text, stretched images, script errors and accessibility problems. It also tries the menu, the shell and the videos. GitHub runs the same checks on every push.

## Project videos

Clicking a project plays a short silent video from `assets/video`. The scenes are in `video/src/reels.tsx`, made with [Remotion](https://www.remotion.dev):

```
cd video
npm install
npm run studio          # preview
npm run render          # all of them, or: node render.mjs jarvis
```

## Preview

To preview, run `python -m http.server` in this folder and open http://localhost:8000.

After changing the CV, run `python tools/cv_pdf.py` to make the PDF again.
