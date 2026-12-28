---
'cssnano': minor
---

fix(cssnano): keep custom properties and `style()` queries as written

A style query compares the value of a custom property as text, so `@container style(--theme:black)` stopped matching when `--theme:black` became `--theme:#000`. cssnano no longer shortens custom properties, the `initial-value` of `@property`, the parameter defaults and `result` of `@function`, or `style()` queries. A value that calls a custom function, or that holds `style()` in `if()`, is left as a whole, as is an at-rule prelude with a `style()` query or a custom function. Comments inside this text are kept too, whatever `discardComments` says, since browsers compare them. That includes comments at the end of a value that no semicolon ends, which now stay with the value when rules are merged, also at the top level of the stylesheet and when `merge` is the only plugin enabled.

`colormin` now leaves custom properties alone by default. Set its `transformCustomProperties` option to `true` to minify their colors. The same option of `convertValues` now also covers `initial-value` and `result`.
