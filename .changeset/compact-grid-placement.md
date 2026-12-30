---
'cssnano': patch
---

fix(cssnano): omit spaces around slashes in merged grid placement

Merging grid placement longhands now writes `grid-row`, `grid-column` and `grid-area` with compact slash separators. For example, a merged `grid-area` now reads `grid-area:1/1/2/3`.

Rules whose grid placement is equal can now be merged when one of them used longhands.
