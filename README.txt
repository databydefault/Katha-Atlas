KATHA - Celestial landing page + interactive atlas

Run locally from this folder:
  python3 -m http.server 8000
Then open http://localhost:8000/ (or story.html).

The landing hero uses katha-celestial-parchment.webp as its decorative background.
The world map is NOT an image: it is drawn as individual SVG country paths from
world-atlas (Natural Earth), with hover, click-to-select, country search, zoom,
reset and scroll-linked story chapters.

The map's geographic data and D3/topojson libraries load from public CDNs, so
an internet connection is required for the interactive atlas.
data.js holds Katha sessions 1–16 (April 2025 – December 2026).

Map data (countries.json): Natural Earth (public domain) for other countries. India's boundary is
by the DataMeet India community (https://github.com/datameet/maps), CC BY 4.0, simplified.

Adding sessions: open admin.html on the website (it is not linked from any public page).
You need a GitHub fine-grained token: github.com/settings/personal-access-tokens/new
Repository access: only Katha-Atlas. Permissions: Contents, Read and write. Set an expiry date.
