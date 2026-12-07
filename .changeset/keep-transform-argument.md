---
"cssnano": patch
---

Leave a transform function unchanged when shortening it would keep `translate()` or `scale()` and the kept argument is a substitution such as `var()`, `env()` or `attr()`: a comma in the substituted value could make the shorter form valid where the original was invalid. As a result, `scale(var(--a), var(--a))` is no longer shortened. A length after a custom property is no longer dropped either, and a transform function whose kept argument has a comment beside it stays unchanged so the comment is not moved.
