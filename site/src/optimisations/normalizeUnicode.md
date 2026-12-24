This optimisation can convert `unicode-range` descriptors to use the shorter
wildcard ranges when a particular value meets the wildcard criteria. Values will
be converted when the code matches `0` & `f` in the same place on both sides
of the range. So, `u+2000-2fff` can be converted to `u+2???`, but `u+2100-2fff`
will be left as it is.


## HTML email compatibility

Gmail has been reported to discard an entire style block when it contains
certain lowercase or wildcard `unicode-range` forms
([compatibility report](https://github.com/hteumeuleu/email-bugs/issues/167)).
If your email styles already use compatible descriptors such as
`U+0000-00FF`, disable this optimisation to preserve them.

```js
module.exports = {
    plugins: [
        require('cssnano')({
            disable: ['normalizeUnicode'],
        }),
    ],
};
```

This leaves the other optimisations enabled.
