---
'cssnano': patch
---

fix(cssnano): keep a comma after the font size

A comma between the size or line height of `font` and the family is no longer removed. `font: 12px,serif` stays as written instead of becoming `font:12px serif`, which turned a declaration browsers ignore into one they apply.
