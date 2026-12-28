---
'cssnano': patch
---

fix(cssnano): keep `alignment-baseline:baseline`

Chromium's initial value of `alignment-baseline` is `auto`, not `baseline`, so replacing it with `initial` changed the computed value.
