---
'cssnano': patch
---

fix(cssnano): keep shortened values apart from the tokens they touch

A shortened value no longer joins the token before or after it. A space now separates the two, so an invalid declaration stays invalid: in a gradient, `blue 5%5px` after `red 10%` becomes `blue 0 5px` instead of `blue 05px`, and `blue 5%px` becomes `blue 0 px` instead of `blue 0px`. Likewise `left.25turn` becomes `left 90deg`, `1-0.0em` becomes `1 0`, and `-#f00` becomes `- red`. Numbers that were previously left unshortened to stay apart are now shortened too, as `0px.5px` to `0 .5px`. In a position, `left%` becomes `0 %` instead of `0%`, and `+left` becomes `+ 0` instead of `+0`. A number that directly follows a `+` or `-` it would join stays as written, since a space would make the sign an operator in a math function.
