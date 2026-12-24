import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { passthroughCSS } = processCSSFactory(plugin);

// Joining the two `.a` rules would change which rule wins on an element that
// matches both classes, so each input must stay as written.
for (const side of ['top', 'right', 'bottom', 'left']) {
  test(
    `should keep a rule apart when inset-${side} between two rules overrides the ${side} they set`,
    passthroughCSS(`.a{${side}:1px}.b{inset-${side}:2px}.a{${side}:3px}`)
  );
}

for (const [shorthand, longhand] of [
  ['inset', 'inset-back'],
  ['inset', 'inset-front'],
  ['place-items', 'z-align-items'],
  ['place-self', 'z-align-self'],
]) {
  test(
    `should keep a rule apart when ${shorthand} between two rules resets the ${longhand} they set`,
    passthroughCSS(
      `.a{${longhand}:initial}.b{${shorthand}:inherit}.a{${longhand}:unset}`
    )
  );
}
