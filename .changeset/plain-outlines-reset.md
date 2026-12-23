---
"cssnano": patch
---

fix(postcss-reduce-initial): keep `outline-color:initial` and `text-emphasis-position:initial` as written

The specs changed the initial value of both properties to `auto`, so cssnano wrote `outline-color:auto` and `text-emphasis-position:auto`. No browser parses the first one, and only Firefox parses the second one, so the declaration was dropped.
