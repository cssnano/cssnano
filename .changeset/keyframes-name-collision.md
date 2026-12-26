---
'cssnano': patch
---

fix(cssnano): keep `@keyframes`, `@counter-style`, counter and grid names as written when a shortened name would match a definition or reference that keeps its spelling, and keep an `@keyframes` name that is also written in quotes

Also keep `@keyframes`, `@counter-style`, counter and grid names that a custom property, an `@property` initial value, the result of an `@function`, a parameter default of an `@function` or `@mixin`, or an `@apply` argument spells, keep grid lines that share their name with an area's implicit lines, and rename counter styles named in `string-set` (which `discardUnused` now keeps).
