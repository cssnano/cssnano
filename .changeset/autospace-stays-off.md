---
'cssnano': patch
---

fix(postcss-reduce-initial): keep `text-autospace:initial` as written

The initial value is `normal` in the spec, but `no-autospace` in Chrome, Firefox and Safari, so `text-autospace:normal` turned the spacing on.
