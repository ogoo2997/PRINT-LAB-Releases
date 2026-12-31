# Web Studio checks

Serve the repository root over HTTP, for example with `python3 -m http.server 8017 --bind 127.0.0.1`. With Node.js 22+, Playwright and its Chromium browser installed, run `node tests/web-studio.cjs`. Set `CHROMIUM_PATH` to use an installed Chromium. An optional URL ending in a slash selects a different local server with a staged copy of the site.

The browser checks the catalog, compares each style pixel for pixel against the plugin's proof renderer, opens every paper texture, and tests transparent output. It then opens a local image, changes language, shuffles a category, checks history, exports separations on a narrow screen and follows a legacy gallery link. The test reports requests to other origins and any non-GET request.

## Static site files

The site root uses `index.html`, `web/`, the two existing marks and the sample image under `proofs/`. The editor reads the following files directly from the public plugin snapshot.

- `plugin/engine/` contains the three unmodified engines.
- `plugin/styles.json` and `plugin/lang/terms.txt` describe the catalog and labels.
- `plugin/assets/styles/` and `plugin/assets/paper/` supply the thumbnails and paper files. The browser loads the full paper texture only on demand.

Keep these paths identical on main and gh-pages when updating the engine. Update the version in `web/core.js` and the optional installer link and version in `web/studio.js` together. The separate 36-print gallery uses `gallery.html`, `gallery.js`, `site.css`, `try/` and `proofs/`.
