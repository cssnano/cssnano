Removes at-rules which have the same identifier as another; for example two
instances of `@keyframes one`. As the browser will only count the *last* of
these declarations, all others can safely be removed.

A `@keyframes` or `@counter-style` rule inside `@media` or `@supports` overrides a global one only in some browsers, so these are handled separately.
