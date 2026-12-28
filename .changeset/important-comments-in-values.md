---
'cssnano': patch
---

fix(cssnano): keep important comments when minifying values

`/*!` comments inside a value are no longer dropped when the value is minified, as in `font-family`, `font`, gradients, `display`, `background-repeat` and `calc()`. A value whose rewrite would lose one is left as written. `discardComments` with `removeAll` or `remove` still removes them.
