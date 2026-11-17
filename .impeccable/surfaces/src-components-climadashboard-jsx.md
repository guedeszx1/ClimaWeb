---
version: 1
slug: "src-components-climadashboard-jsx"
primary_target: "src/components/ClimaDashboard.jsx"
related_targets: ["src/index.css","src/components/FilterBar.jsx"]
---

# Surface brief — ClimaWeb platform (all sections under /dashboard)

Scope: whole app shell and the seven sections. Mode: Operate (figures and method notes take Read rules for prose).
Audience and job: climatology students from beginner to post-doc; find which air mass acted where and when, read how measured weather responded, leave with a citable figure. Desk and phone, daylight.
Constraints pinned by the owner: scientific and light by default, dark mode available, Geist family only (Geist + Geist Mono), Portuguese, open reading without login.
Unresolved: UTC day vs local day for INMET aggregation; whether per-station files ship in deploy.

## Direction contract

Owner's choice (2026-11-16): a blend of the synoptic chart world and the category standard, replacing the logbook direction first built.

THESIS: A clean, conventional scientific data platform whose identity comes from the synoptic chart the data is read from. It refuses both the dark admin dashboard and a chart-paper costume: the chart's conventions appear only where they carry information.

OWN-WORLD: Chart-paper white, isobar blue-black ink, cold-front blue as the single action accent and warm-front red for divergence and errors. Familiar product components: bordered panels at 8px radius, a standard filter bar, a stat row. Chart conventions used functionally: station-model glyphs (circle, wind barb, temperature, pressure) summarising a region-day or a station; a front-symbol line marking the active section; high and low pressure letters A and B on pressure extremes; faint isobar contours only behind the page header band. Geist for text, Geist Mono for measured values.

STORY: The visitor recognises the chart language from class, filters like in any data tool, and reads each region's day at a glance from its station-model glyph. Every figure states n, period and source, so they trust it and export it.

FIRST VIEWPORT: App bar with wordmark and section nav, the active item marked by a short cold-front line. A header band with the section title over faint isobars. The filter bar with a live record count. On Visão geral: the map with one station-model glyph per region beside the stat row, then the first figure.

SIGNATURE INTERACTION: Hovering or tapping a station-model glyph decodes it: each plotted element labels itself (vento de SE a 2,1 m/s; 24,3 °C; 1013 hPa; mTa). The same glyph is the day summary in Dia a dia and the station marker in Análise rítmica.

RAISES: destructive actions set apart from neighbours; colour strips and glyphs decode to names on hover and tap; n, period and source on every figure.

FORM: owner-directed blend of the grounded synoptic-chart direction (candidate 1) and the category standard. seed:45d04948fb5125d3

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
