// Counts the sibling steps the merge takes on sheets where a declaration of
// an enclosing rule separates two equal nested rules, the shape that the join
// used to check with a walk of its own. Run it on both revisions and compare
// the printed counts: the scan must take no more steps than before.
import postcss from 'postcss';
import { onlyTransform } from '../../../test/merge/onlyTransform.js';
import { BlockLinks } from '../../../src/ir/blockLinks.js';

const plugin = onlyTransform(['mergeRules']);
const original = BlockLinks.prototype.nextSibling;
let steps = 0;
BlockLinks.prototype.nextSibling = function countedNextSibling(index) {
  steps += 1;
  return original.call(this, index);
};

/**
 * @param {number} copies
 * @return {string} the sheet of `copies` enclosing rules, each with two equal
 * nested rules and a declaration between them
 */
function sheetOf(copies) {
  return Array.from(
    { length: copies },
    (_, i) => `.p${i}{.a${i}{color:red}top:0;.a${i}{color:red}}`
  ).join('');
}

for (const copies of [20, 40, 80]) {
  steps = 0;
  const result = await postcss([plugin()]).process(sheetOf(copies), {
    from: undefined,
  });
  console.log(
    `copies=${copies} sibling-steps=${steps} output-length=${result.css.length}`
  );
}
