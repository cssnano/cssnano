---
'cssnano': patch
---

fix(cssnano): keep rules valid around a stray semicolon

Browsers read a semicolon after a rule, as in `.a{…};.b{…}`, as the start of the next selector and drop that rule. Merging `.a{color:red;width:1px}.b{height:1px;width:1px};` put the semicolon before `.b{height:1px}`, so browsers dropped a rule that applied before. A semicolon that no rule follows is now removed. One that a rule follows stays with that rule, which no longer merges with others.
