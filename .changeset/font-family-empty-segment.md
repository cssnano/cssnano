---
'cssnano': patch
---

fix(postcss-minify-font-values): keep a font family list with a stray comma as written

A browser ignores `font-family:a,`, but it became `font-family:a`, which browsers apply.
