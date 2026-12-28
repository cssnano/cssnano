import type { ValueBuffer } from '../values/valueBuffer.js';
/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ValueBuffer} from '../values/valueBuffer.js' */
/** @import {TokenEdit} from '../values/valueBuffer.js' */
/**
 * Lowercases the function names of a value, including `url(` of an unquoted
 * URL, which CSS compares case-insensitively. A legacy IE `expression()` holds
 * JavaScript, so its whole value stays, as does a name after the `.` of a
 * `progid:` filter.
 *
 * @param {ValueBuffer} buffer
 * @return {void}
 */
export default function lowercaseFunctionNames(buffer: ValueBuffer): void;
//# sourceMappingURL=functionNames.d.ts.map