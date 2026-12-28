---
'cssnano': patch
---

fix(cssnano): keep the meaning of CSS when removing comments

Removing a comment no longer changes selectors and names in at-rules: `@scope (.a/*c*/.b)` stays a compound selector and `@layer a/*c*/.b` stays one layer name. A removed comment leaves a space between two components of a value. In selectors and names it leaves an empty comment, and only where the tokens around it would join. Whitespace written in the source is no longer tidied around it.
