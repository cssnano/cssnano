---
"cssnano": patch
---

fix(cssnano): lowercase media types and feature names so equal `@media` queries join

`@media SCREEN` and `@media screen` now produce the same output. Feature names inside nested parentheses or after a value in range syntax, feature values, units and `@container` names keep their case.
