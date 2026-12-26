---
'cssnano': patch
---

fix(cssnano): keep style queries matching the custom properties they test

A style query compares an unregistered custom property token by token, so `@container style(--theme:black)` stopped matching when `--theme:black` became `--theme:#000`. Custom properties that a `style()` query in the same stylesheet tests now keep their colors, urls and math as written. So do `if()` values whose `style()` query tests a custom property that the stylesheet declares.
