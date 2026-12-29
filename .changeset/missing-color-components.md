---
'cssnano': patch
---

fix(cssnano): keep `none` components and hues that a color mix uses

`color-mix(in srgb,rgb(none 0 0),red)` became `color-mix(in srgb,#000,red)`, which is half as red: a `none` component takes the value of the other color. Colors with a `none` component are now kept as written. So are `hsl()` and `hwb()` colors in a `color-mix()` or gradient that mixes in `hsl` or `hwb`, where even a gray keeps its hue.
