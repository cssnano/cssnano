---
'cssnano': patch
---

fix(cssnano): normalize repeat keywords around a background size

`background:url(cat.jpg) center/cover repeat no-repeat` now becomes `background:url(cat.jpg) center/cover repeat-x`, and the same pair before the position and size is normalized too. A size separator stopped the whole layer from being rewritten, although the repeat keywords may stand on either side of it.
