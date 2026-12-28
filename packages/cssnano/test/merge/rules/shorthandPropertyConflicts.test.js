import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS } = processCSSFactory(plugin);

// On an element that matches both classes the last rule wins, so the shorthand
// has to stay after the longhand it overrides.
for (const [shorthand, value, longhand, longhandValue] of [
  ['event-trigger', '--open click', 'event-trigger-name', '--close'],
  ['event-trigger', '--open click', 'event-trigger-source', 'keypress'],
  ['text-box', 'trim-both cap alphabetic', 'text-box-trim', 'none'],
  ['text-box', 'trim-both cap alphabetic', 'text-box-edge', 'text'],
  ['view-timeline', '--card block', 'view-timeline-inset', '20%'],
  ['white-space', 'pre', 'white-space-trim', 'discard-inner'],
  ['page-break-after', 'always', 'break-after', 'auto'],
  ['page-break-before', 'always', 'break-before', 'auto'],
  ['page-break-inside', 'avoid', 'break-inside', 'auto'],
]) {
  test(
    `should not move ${shorthand} before a rule that sets ${longhand}`,
    processCSS(
      `.a{color:red}.b{${longhand}:${longhandValue}}.a{${shorthand}:${value}}`,
      `.b{${longhand}:${longhandValue}}.a{color:red;${shorthand}:${value}}`
    )
  );
}
