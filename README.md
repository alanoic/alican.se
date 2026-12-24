# alican.se

My personal site and CV. Plain HTML, CSS and JavaScript, no frameworks.

## Editing

- `index.html` holds all the content, for both the page and the CV.
- `css/style.css` holds the design. The A4 layout of the CV is the `@media print` block at the end.
- `js/main.js` runs the breakable name.
- `js/typecat.js` runs the [typecat](https://github.com/alanoic/typecat) demo. `js/typecat-dictionary.js` is a copy of its dictionary.
- `images/profile.jpg` is the photo on both the page and the CV. Use a square image.

## Publishing

Every push to `main` starts `.github/workflows/deploy.yml`. It prints the page to `Alican-Bircan-CV.pdf` with headless Chrome and publishes the site to GitHub Pages, so the CV always matches the page. The PDF is not stored in the repository. If the CV grows past one page, the run shows a warning.

The repository setting **Settings → Pages → Source** must be **GitHub Actions**. The custom domain is set on the same page, so no `CNAME` file is needed.

To build it locally, run `tools/build-site.sh` with the path to Chrome or Chromium, then open `_site/index.html`.

## Credits

Fonts: Anybody and Familjen Grotesk, both under the SIL Open Font License (see `fonts/`). Icons: Bootstrap Icons (MIT).
