import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '../../script/ir/lib/propertyGroups.json' with { type: 'json' };
import { isConflictingProp } from '../../script/ir/lib/propertyRelations.js';
import { conflicts } from '../../script/ir/lib/tableConflicts.js';
import longhandsData from '../../src/ir/data/longhands.json' with { type: 'json' };
import { longhandsSetBy } from '../../script/ir/lib/webrefProperties.js';
import { longhandsOf, PropertyNames } from '../../src/ir/propertyTable.js';

// Every property the webref data names, plus its aliases.
const known = [
  ...new Set([...data.properties, ...Object.keys(data.aliases)]),
].toSorted();

const setsLonghands = longhandsSetBy(longhandsData.shorthands);

// The family tables' own answer: two names conflict when the longhands they
// set intersect. Independent of the group and alias data the relation uses.
function familyConflicts(a, b) {
  const longhandsA = setsLonghands(a);
  const longhandsB = setsLonghands(b);
  for (const longhand of longhandsA) {
    if (longhandsB.has(longhand)) return true;
  }
  return false;
}

// Pairs of known names the shipped relation makes conflicting while the current
// relation does not. Each needs a specification reason here, or the entry it
// comes from is removed; an empty list means no saving is lost.
const lostSavings = [];

test('the shipped relation keeps every conflict the current relation has on every known pair', () => {
  for (let i = 0; i < known.length; i++) {
    for (let j = i; j < known.length; j++) {
      if (isConflictingProp(known[i], known[j])) {
        assert.strictEqual(
          conflicts(known[i], known[j]),
          true,
          `${known[i]} / ${known[j]}`
        );
      }
    }
  }
});

test('the shipped relation adds no conflict on known pairs beyond the lost-savings ledger', () => {
  const added = [];
  for (let i = 0; i < known.length; i++) {
    for (let j = i; j < known.length; j++) {
      if (
        conflicts(known[i], known[j]) &&
        !isConflictingProp(known[i], known[j])
      ) {
        added.push([known[i], known[j]]);
      }
    }
  }
  assert.deepStrictEqual(added, lostSavings);
});

test('the shipped relation keeps every conflict the family tables claim', () => {
  for (let i = 0; i < known.length; i++) {
    for (let j = i; j < known.length; j++) {
      if (familyConflicts(known[i], known[j])) {
        assert.strictEqual(
          conflicts(known[i], known[j]),
          true,
          `${known[i]} / ${known[j]}`
        );
      }
    }
  }
});

test('the shipped relation treats names that differ only by ASCII case as one property', () => {
  assert.strictEqual(conflicts('COLOR', 'color'), true);
  assert.strictEqual(conflicts('Margin-Top', 'margin-top'), true);
});

test('the shipped relation keeps custom properties case-sensitive', () => {
  assert.strictEqual(conflicts('--Foo', '--foo'), false);
  assert.strictEqual(conflicts('--Foo', '--Foo'), true);
});

test('the shipped relation matches the current relation for a name that is not a property', () => {
  assert.strictEqual(
    conflicts('coloſ', 'color'),
    isConflictingProp('coloſ', 'color')
  );
});

test('a property table keys custom properties by their exact, case-sensitive name', () => {
  const names = new PropertyNames();
  assert.strictEqual(names.keysOf('--Foo').key, '--Foo');
  assert.strictEqual(names.keysOf('--\\66 oo').key, '--foo');
  assert.notStrictEqual(names.keysOf('--Foo').key, names.keysOf('--foo').key);
});

test('a property table keys a known name to its longhands and their group sides', () => {
  const keys = new PropertyNames().keysOf('margin-inline-start');
  assert.strictEqual(keys.custom, false);
  assert.strictEqual(keys.known, true);
  assert.deepStrictEqual(keys.longhands, [
    {
      name: 'margin-inline-start',
      side: 'margin:true',
      opposite: 'margin:false',
    },
  ]);
});

test('a property table keys all as all, and the escaped spelling of all as the same keys', () => {
  const names = new PropertyNames();
  const all = names.keysOf('all');
  assert.strictEqual(all.all, true);
  assert.strictEqual(names.keysOf('\\61 ll'), all);
});

test('a property table gives a vendor-prefixed name the name and longhands of the property it aliases', () => {
  const names = new PropertyNames();
  const prefixed = names.keysOf('-webkit-transition');
  const standard = names.keysOf('transition');
  assert.strictEqual(prefixed.name, standard.name);
  assert.deepStrictEqual(prefixed.longhands, standard.longhands);
});

test('a property table gives two spellings of one name the same keys object', () => {
  const names = new PropertyNames();
  assert.strictEqual(names.keysOf('COLOR'), names.keysOf('color'));
});

test('a property table gives a vendor-prefixed name and its standard name different ids', () => {
  const names = new PropertyNames();
  const prefixed = names.keysOf('-webkit-transition');
  const standard = names.keysOf('transition');
  assert.notStrictEqual(prefixed.id, standard.id);
});

test('a property table gives each distinct name a different id', () => {
  const names = new PropertyNames();
  assert.notStrictEqual(names.keysOf('color').id, names.keysOf('margin').id);
});

test('border sets the border-image longhands it resets without naming them', () => {
  const border = new Set(longhandsOf('border'));

  for (const property of [
    'border-image-source',
    'border-image-slice',
    'border-image-width',
    'border-image-outset',
    'border-image-repeat',
  ]) {
    assert.ok(
      border.has(property),
      `border resets ${property}, so a declaration cannot move past one`
    );
  }
});

test('a physical box shorthand sets no flow-relative longhand because flow-relative properties only alias the physical ones', () => {
  assert.deepEqual(
    new Set(longhandsOf('scroll-padding')),
    new Set([
      'scroll-padding-top',
      'scroll-padding-right',
      'scroll-padding-bottom',
      'scroll-padding-left',
    ])
  );
  assert.ok(!longhandsOf('inset').some((name) => name.includes('-block')));
  assert.ok(!longhandsOf('inset').some((name) => name.includes('-inline')));
});

test('an axis shorthand sets its start and end longhands', () => {
  assert.deepEqual(
    new Set(longhandsOf('margin-block')),
    new Set(['margin-block-start', 'margin-block-end'])
  );
  assert.deepEqual(
    new Set(longhandsOf('inset-inline')),
    new Set(['inset-inline-start', 'inset-inline-end'])
  );
});
