---
'cssnano': patch
---

fix(cssnano): keep an `animation` with a second easing function as written

`animation:linear steps(2)` is invalid, but it became `steps(2) linear`, which is valid and runs the keyframes called `linear`.
