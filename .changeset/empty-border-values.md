---
'cssnano': patch
---

fix(cssnano): do not crash on an empty `border-width`, `border-style` or `border-color`

A value that is empty or holds only a comment, as in `a{border-color:/* none */}`, threw a `TypeError`. Such a declaration is invalid, so it no longer takes part in merging.
