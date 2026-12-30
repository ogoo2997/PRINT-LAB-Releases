'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const roll = require('../engine/random')(require('../engine/halftone'));
const {catalog, resolveStyle, selectCategory, searchStyles} = require('../tools/style-index');
const ids = items => items.map(s => s.id);

// Both the shipped snapshot and the live catalog must follow panel order.
execFileSync(process.execPath, [require.resolve('../tools/style-index'), '--check']);
assert.deepEqual(require('../styles.json'), catalog);
assert.deepEqual(ids(catalog.styles), ids(roll.recipes));
assert.deepEqual(selectCategory('ALL'), catalog.styles);
assert.deepEqual(selectCategory('全部'), catalog.styles);
assert.equal(catalog.categories.reduce((n, g) => n + g.count, 0), roll.recipes.length);
for (const {id, name, count} of catalog.categories) {
  const entries = selectCategory(name);
  assert.equal(entries.length, count);
  assert.deepEqual(entries, selectCategory(id));
  assert.deepEqual(ids(entries), roll.findStyles(id));
}
for (const r of roll.recipes) {
  const entry = resolveStyle(r.id);
  assert.equal(resolveStyle(r.name), entry);
  assert.equal(resolveStyle(r.en), entry);
  assert.equal(entry.mode, r.mode);
  assert.equal(entry.thumbnail, 'assets/styles/' + r.id + '.png');
  assert.ok(entry.tags.every(tag => typeof tag === 'string' && tag.length));
}
assert.equal(resolveStyle('  Ｎｉｇｈｔ　 DITHER ').id, 'nightglow');
assert.ok(resolveStyle('postcard').tags.includes('瓦楞紙'));
assert.ok(resolveStyle('nightglow').tags.includes('像素'));
// "Glow" as a keyword also matches the neon preset in the Optics category.
assert.ok(!ids(selectCategory('發光')).includes('neon'));
assert.ok(ids(searchStyles('發光')).includes('neon'));
for (const term of ['夜晚、像素', '復古', 'ＣＲＴ', 'unknown-style']) {
  assert.deepEqual(ids(searchStyles(term)), roll.findStyles('all', term));
}
for (const term of ['', '夜光', 'unknown-style']) {
  assert.throws(() => resolveStyle(term), /找不到風格/);
  assert.throws(() => selectCategory(term), /找不到分類/);
}
console.log('PASS style index, aliases, categories and search for ' + catalog.styles.length + ' recipes');
