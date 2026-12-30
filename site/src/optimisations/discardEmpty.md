Removes empty rules, media queries & rules with empty selectors, as they
do not affect the output.

Empty `@keyframes`, `@position-try` and `@function` rules that have a name are
kept, since they can override an earlier rule with the same name.
