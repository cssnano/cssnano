---
'cssnano': patch
---

fix(cssnano): do not let an empty `border` delete an earlier border declaration

A browser ignores an empty value, but `a{border:1px solid red;border:}` became `a{border:}`. An empty declaration now stays out of merging.
