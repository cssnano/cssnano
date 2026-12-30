---
'cssnano': patch
---

fix(cssnano): write merged `list-style` values in the same order as authored ones

Merging `list-style` longhands now writes the type, then the position, then the image. For example, a merged value now reads `list-style:square inside url(a.png)`.

A second run no longer reorders the value, and rules whose `list-style` is equal can now be merged when one of them used longhands.

Longhands with a `none` type, an `inside` position and a `none` image now merge too, into `list-style:none inside`.
