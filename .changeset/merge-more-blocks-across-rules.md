---
"cssnano": patch
---

fix(cssnano): merge more identical `@media` blocks

cssnano joins identical `@media` blocks separated by other rules when doing so cannot change which styles win. Before, a rule in between that set the same property on a different element could prevent the merge, especially when the block contained nested CSS. For example,

```css
@media print{p{@media screen{color:red}}}h1{color:blue}@media print{h1{color:green}}
```

was left unchanged and now minifies to

```css
h1{color:blue}@media print{p{@media screen{color:red}}h1{color:green}}
```

Output can change for other stylesheets with repeated `@media` blocks, but it renders the same.
