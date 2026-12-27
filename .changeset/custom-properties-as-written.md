---
'cssnano': patch
---

fix(cssnano): keep custom properties and `style()` queries as written

A style query compares the value of a custom property as text, so `@container style(--theme:black)` stopped matching when `--theme:black` became `--theme:#000`. cssnano no longer shortens custom properties, the `initial-value` of `@property`, the parameter defaults and `result` of `@function`, or `style()` queries. A value that calls a custom function, or that holds `style()` in `if()`, is left as a whole. Comments are still removed.

`colormin` now leaves custom properties alone by default. Set its `transformCustomProperties` option to `true` to minify their colors. The same option of `convertValues` now also covers `initial-value` and `result`.
