---
'cssnano': patch
---

fix(cssnano): keep a value such as `z-index:1.0`, which is invalid CSS because the property only takes an integer, instead of shortening it into a valid one
