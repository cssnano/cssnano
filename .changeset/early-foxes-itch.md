---
"cssnano": patch
---

fix(cssnano): replace `initial` with each spec's initial value

`postcss-reduce-initial` took some initial values from mdn-data that disagree with the specs. `stop-opacity:initial` and `flood-opacity:initial` became the invalid `black`, and `speak-as:initial` became the invalid `auto`. They now become `1`, `1` and `normal`. `min-inline-size:initial` and `min-block-size:initial` now become `auto` instead of `0`, and `font-synthesis-position:initial` becomes `auto` instead of `none`. `overflow-block:initial` and `overflow-inline:initial` are left as written, since their initial value `visible` is not shorter.
