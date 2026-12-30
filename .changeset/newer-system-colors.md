---
'cssnano': patch
---

fix(cssnano): do not merge keywords into a shorthand that a target browser cannot parse

A browser ignores a whole declaration for one keyword it does not know. Newer system colors such as `AccentColor` are now merged into a shorthand, or replace an earlier color, only when every target browser supports them. `flex-basis:content` is no longer merged into `flex` for Safari before 15.4.
