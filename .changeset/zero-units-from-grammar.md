---
'cssnano': patch
---

fix(postcss-convert-values): drop the unit of a zero only where the grammar accepts it everywhere

Invalid declarations such as `transform-origin:left top 0%`, `clip:rect(0%,0%,0%,0%)` and `transform:translate3d(0,0,0%)` became valid, and in quirks mode `border-color:1.0` changed color. A zero now keeps its unit where the grammar also takes another kind of number, as in `tab-size:0px` or `border-image-width:0px`, and numbers stay as written in the color properties where quirks mode reads them.
