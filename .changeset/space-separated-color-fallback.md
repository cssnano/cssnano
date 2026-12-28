---
'cssnano': patch
---

fix(cssnano): keep the color before a space-separated `rgb()` or `hsl()`

A browser without the space-separated form, such as Internet Explorer 11, ignores `border-top-color: rgb(1 2 3/50%)` and uses the color declared before it. That color is now removed only when every target browser supports the newer form.
