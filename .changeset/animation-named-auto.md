---
'cssnano': patch
---

fix(cssnano): keep an animation named `auto` behind its duration

`animation:1s auto` runs the keyframes called `auto` for one second. In `animation:auto 1s`, `auto` is the duration, `1s` is the delay, and there is no name.
