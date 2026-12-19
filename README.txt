KATHA — Celestial landing page + interactive atlas

Run locally from this folder:
  python3 -m http.server 8000
Then open http://localhost:8000/ (or story.html).

The landing hero uses katha-celestial-parchment.webp as its decorative background.
The world map is NOT an image: it is drawn as individual SVG country paths from
world-atlas (Natural Earth), with hover, click-to-select, country search, zoom,
reset and scroll-linked story chapters.

The map's geographic data and D3/topojson libraries load from public CDNs, so
an internet connection is required for the interactive atlas.
Country/story content in data.js is illustrative sample content.
