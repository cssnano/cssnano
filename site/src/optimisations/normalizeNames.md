Lowercases property, descriptor, at-rule and function names, which CSS compares case-insensitively. Only the name of a function changes, never its arguments: `VAR(--Foo)` becomes `var(--Foo)`, and `translateX()` becomes `translatex()`.

Names that hold anything but letters, digits and hyphens, or start with a digit, stay as written, which covers browser hacks, preprocessor syntax and escapes. So do the names whose case matters:

- custom properties (`--*`)
- `@CHARSET`, since browsers ignore it unless it is lowercase
- the names declared in the blocks of `@font-feature-values`

Function names also stay as written:

- custom functions (`--*()`), whose names are case-sensitive
- in the values of custom properties and of the `initial-value` and `result` descriptors, whose text can be read
- in values with a `style()` query or a custom function, which compare text
- in at-rule preludes, such as `@supports`
- in the legacy IE `progid:` filters and `expression()`

It takes no options. The `lite` preset does not run it.
