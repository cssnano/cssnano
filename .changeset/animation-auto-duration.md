---
'cssnano': patch
---

fix(cssnano): read `auto` as an `animation` duration

An `auto` with no time before it is now ordered as the duration, so `animation:auto 1s fade` becomes `fade auto 1s`.
