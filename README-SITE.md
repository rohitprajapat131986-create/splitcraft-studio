# SplitCraft Studio — site (v4)

Multi-page static site with hash routing. Every tool has its own page and runs fully in the browser.

## Run locally

Any static server works:

```
python3 -m http.server 8080
# open http://localhost:8080/index.html
```

## Deploy

Push to the `main` branch — GitHub Pages serves the repo root. Open `/index.html`.

## Structure

```
index.html            app shell (nav, search, router mount, footer)
tools.js              tool registry (slug, category, name, desc, engine, ui)
engines.js            all engine functions (pure client-side)
js/router.js          hash router (#/, #/category/:slug, #/tools/:slug, #/search?q=)
js/app.js             route table + lazy CDN loading (JSZip, pdf-lib)
js/components/*       nav, toolcard, searchbar
js/pages/*            home, category, tool, search, static (about/privacy/terms)
css/main.css          layout, nav, footer
css/components.css    cards, forms, result panel
css/pages.css         page-specific styles
studio.css            design tokens + base components
```

## Routes

- `#/` home
- `#/category/:slug` category page
- `#/tools/:slug` tool page
- `#/search?q=` search results
- `#/about`, `#/privacy`, `#/terms`

## Adding a tool

1. Add an entry in `tools.js` with a unique `slug`, `category`, `engine` and `ui` type.
2. Add the engine function in `engines.js` (`window.SC.ENGINES.<engine>`).
3. If the `ui` type is new, add its input markup in `js/pages/tool.js`.

## Notes

- Nothing is uploaded: file work uses the File API, Canvas and WebAssembly.
- `hub.html` and the older studio pages remain for existing links.
- MIT licence.
