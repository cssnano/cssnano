Removes empty rules, media queries & rules with empty selectors, as they
do not affect the output.

An empty `@font-face` or `@page` is removed too. Other empty at-rules are kept,
since they can have an effect: an empty `@keyframes` overrides an earlier one
with the same name.

## Misplaced `@else`, `@import` and `@namespace`

[CSS Conditional 5](https://drafts.csswg.org/css-conditional-5/) makes an
`@else` invalid unless it directly follows its conditional group. Browsers do not
implement `@else` yet. Removing what separates it from a group would make it
valid, so cssnano removes the invalid `@else` instead.

Browsers ignore an `@import` or `@namespace` that follows other valid rules,
apart from the few that may precede it, such as `@charset`. Removing those rules
would make the at-rule apply, so cssnano removes the ignored at-rule instead.

You cannot turn these two removals off. They are not part of this optimisation:
they stop other optimisations from changing what your CSS does.

## The "kept every rule" warning

cssnano is sure that every browser accepts only a few rules, such as `a{}`,
`.a{}` or `@media`. If an `@import` or `@namespace` follows only other rules,
such as `:hover{}` or `@supports`, cssnano cannot tell whether it applies. It
then removes and merges no rules in that style sheet, and warns:

> cssnano kept every rule, since removing or merging one could change whether
> this @import applies. Move it to the top of the style sheet.
