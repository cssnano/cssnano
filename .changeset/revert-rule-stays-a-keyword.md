---
'cssnano': patch
---

fix(cssnano): treat `revert-rule` as a CSS-wide keyword everywhere, so longhands holding it are not merged into a shorthand as if it were a custom identifier
