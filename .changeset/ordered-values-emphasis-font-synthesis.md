---
"cssnano": minor
---

feat(cssnano): order `text-emphasis`, `text-emphasis-style`, and `font-synthesis` values

`postcss-ordered-values` now normalizes unordered declarations for `text-emphasis`, `text-emphasis-style` (including `-webkit-text-emphasis` and `-webkit-text-emphasis-style`), and `font-synthesis` into canonical spec order.

`border`, its side and logical shorthands, `outline`, `column-rule`, `box-shadow`, and `text-emphasis` now reorder only real colors (valid hex colors, color functions, named and system colors, `currentcolor`). Values with other words, such as vendor color keywords like `-webkit-focus-ring-color` or `invert`, are left as written. A function named like a width keyword, such as `thin(1)`, is no longer taken for a border width.
