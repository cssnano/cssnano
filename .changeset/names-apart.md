---
'cssnano': patch
---

fix(cssnano): keep minified colors and easing keywords apart from their neighbours

`border:solid#f00` became the invalid `border:solidred`, and `cubic-bezier(.25,.1,.25,1)1s` became `ease1s`. A color name or an easing keyword now takes a space where it would join the token it touches.
