---
'cssnano': patch
---

fix(cssnano): keep components apart when a comment follows a hex escape

A comment ends a hex escape, so the space after it separates two components. Removing the comment no longer lets the escape take that space: the selector `.\66/**/ .b` now becomes `.\66  .b`, with two spaces, instead of `.\66.b`, which matches other elements. Values and at-rule preludes keep the space the same way.
