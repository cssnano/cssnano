Unquotes `url()` values and trims surrounding whitespace. The URL (Uniform Resource Locator) itself is left byte-identical: removing dot segments or duplicate slashes, decoding percent-escapes or stripping a trailing dot from the host does not give the same resource on every server.

## Security

This package optimizes `url()` values for output size. It does not provide URL validation, sanitization, or security-policy enforcement.

If CSS may originate from untrusted users, apply your URL policy to the final output before using it in a security-sensitive context.
