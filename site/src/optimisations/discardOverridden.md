Removes `@keyframes` rules which have the same name as a later one. As the
browser will only count the *last* of these rules, all others can safely be
removed.

A `@keyframes` rule inside `@media` or `@supports` overrides a global one only
when its condition holds, so only rules in the same place are compared.
