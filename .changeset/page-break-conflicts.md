---
'cssnano': patch
---

fix(cssnano): do not move `page-break-*` past `break-*`

`page-break-after`, `page-break-before` and `page-break-inside` set `break-after`, `break-before` and `break-inside`, so merging rules could move one past the other and change which declaration wins.
