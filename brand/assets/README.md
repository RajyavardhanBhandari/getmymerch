# GetMyMerch Brand Assets

This directory is the canonical home for approved brand artwork. Keep the final uploaded logo as the visual source of truth; SVGs here are scalable working variants for web use.

## Directory strategy

```
brand/
├── GETMYMERCH_BRAND_GUIDELINES.md
└── assets/
    ├── README.md
    ├── favicon.svg                 # Browser favicon (icon-only)
    └── logo/
        ├── getmymerch-logo.svg     # Primary full logo, transparent canvas
        ├── getmymerch-logo-compact.svg  # Emblem and name, for small sizes
        ├── getmymerch-logo-light-bg.svg # Full logo on white background
        ├── getmymerch-logo-dark-bg.svg  # Full logo on dark background
        └── getmymerch-icon.svg     # Standalone symbol, transparent canvas
```

## Usage

- **Primary transparent logo:** preferred for website headers, documents, and flexible layouts.
- **Compact logo:** use where the small line of text would be unreadable, below about 80 px high.
- **Light-background version:** use on white or very light surfaces.
- **Dark-background version:** use on dark surfaces; ensure legibility.
- **Icon-only:** use for app tiles, social avatars, and compact placements.
- **Favicon:** use the icon-only SVG in the website's favicon link.

All of these files, and the favicon, come from `tools/brand/logo.py`. Change that script and run it, rather than editing the files. Words are stored as outlines so they never depend on a font.

Avoid stretching, recoloring, adding effects, or redrawing the approved master artwork. For print deliverables, use the original high-resolution master and prepare production-ready formats (SVG/PDF/PNG) as needed. Raster exports (PNG at 1x/2x/4x and favicon 16/32/48) can be generated from these SVGs during build or design export.
