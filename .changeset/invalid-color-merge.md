---
'cssnano': patch
---

fix(cssnano): do not merge a color function that a browser may reject

A browser ignores a longhand such as `border-top-color: rgb(foo)`, but drops a whole shorthand that holds it. Border, outline, column-rule and text colors are now merged only when the color syntax is recognized. `lab()`, `lch()`, `color()` outside sRGB, relative colors, `color-mix()`, `light-dark()` and colors with math functions or comments are left as written.
