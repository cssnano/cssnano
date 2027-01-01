---
'postcss-svgo': patch
---

fix(postcss-svgo): keep the SVG element that the URL fragment references

SVGO does not know about the fragment of a data URI, so in `filter:url("data:image/svg+xml,<svg …><filter id='gray'>…</filter></svg>#gray")` it removed the filter as unused and the reference pointed to nothing. An SVG with an element that the fragment names is now left as written.
