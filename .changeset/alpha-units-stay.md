---
'cssnano': patch
---

fix(cssnano): keep an opacity or other alpha value written with a unit such as `px`, which is invalid CSS, instead of clamping it or dropping a zero's unit into a valid number
