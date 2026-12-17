# muhammadabuzarqureshi.github.io

Personal website of Muhammad Abu Zar Qureshi, software developer and IT manager in Lahore, Pakistan.

Live site: https://muhammadabuzarqureshi.github.io/

## Editing

The HTML pages are generated, so don't edit them by hand. Change the text in `tools/content.py`, then run:

```
python tools/build.py
```

It needs Python 3 and nothing else. It reports any page that is cut off or links to a missing file. Page layouts are in `tools/build.py`, styles in `assets/site.css` and scripts in `assets/site.js`. The shell on the About page and behind "Ask" prints facts from `tools/content.py`; its commands and plain-English answers are in `assets/site.js`.

To preview, run `python -m http.server` in this folder and open http://localhost:8000.

After changing the CV, print `cv.html` to PDF (A4) and save it over `assets/Muhammad-Abu-Zar-Qureshi-CV.pdf`.
