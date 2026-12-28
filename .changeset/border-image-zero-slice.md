---
'cssnano': patch
---

fix(postcss-convert-values): keep zero lengths in `border-image`, `mask-border` and `-webkit-mask-box-image`

A slice takes no length, so `border-image:0px` is ignored. It became `border-image:0`, which browsers apply.
