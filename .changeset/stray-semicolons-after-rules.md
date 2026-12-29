---
'cssnano': patch
---

fix(cssnano): keep rules valid around a stray semicolon

At the top level, browsers read a semicolon after a rule, as in `.a{…};.b{…}`, as the start of the next rule and drop that rule. Inside an at-rule such as `@media`, some browsers drop it and others ignore the semicolon. Merging `.a{color:red;width:1px}.b{height:1px;width:1px};` put the semicolon before `.b{height:1px}`, so browsers dropped a rule that applied before. A semicolon that no rule follows is now removed. One that a rule or an at-rule follows stays with it, and that rule or at-rule no longer merges with, or overrides, one without the semicolon.
