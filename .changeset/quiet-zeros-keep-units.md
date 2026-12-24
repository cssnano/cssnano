---
'cssnano': patch
---

fix(postcss-convert-values): keep the unit of a zero where removing it would turn an ignored declaration into a valid one, such as `flex-grow:0px` or `border-top-width:0%`
