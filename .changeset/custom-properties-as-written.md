---
'cssnano': minor
---

fix(cssnano): keep custom properties and `style()` queries as written

A style query compares the value of a custom property as text, so `@container style(--theme:black)` stopped matching when `--theme:black` became `--theme:#000`. cssnano no longer shortens custom properties, the `initial-value` of `@property`, the parameter defaults and `result` of `@function`, or `style()` queries. A value that calls a custom function, or that holds `style()` in `if()`, is left as a whole, as is an at-rule prelude with a `style()` query or a custom function. Comments are still removed, leaving a space only where the tokens around them would join, and the other whitespace in the text that is kept stays as written.

`colormin` now leaves custom properties alone by default. Set its `transformCustomProperties` option to `true` to minify their colors. The same option of `convertValues` now also covers `initial-value` and `result`.
