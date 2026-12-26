---
'cssnano': patch
---

fix(postcss-reduce-initial): correct initial values that differ from browsers

`overflow-block`, `overflow-inline`, `grid-column-gap`, `grid-row-gap`, `animation-duration` and `speak-as` keep `initial`. `min-block-size`, `min-inline-size` and `font-synthesis-position` use `auto`. `font-synthesis:weight style small-caps position` and `ruby-position:alternate` are no longer replaced with `initial`, because some browsers do not parse them.
