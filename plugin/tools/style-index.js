'use strict';
// node tools/style-index.js [--check]
// Use the live library for lookups. styles.json is a snapshot for clients
// that can read the repository but cannot run its JavaScript.
const fs = require('node:fs');
const path = require('node:path');
const roll = require('../engine/random')(require('../engine/halftone'));

const groups = roll.styleGroups.map(([id, name]) => ({id, name}));
const modes = new Map(roll.recipes.map(r => [r.id, r.mode]));
const styles = roll.recipeList().map(({recipe: id, name, en, cat: category, words}) => {
  // Early recipes store their tags in the engine's private search dictionary.
  // Keep its search terms, omitting words already present in the name or ID.
  const known = new Set([id, name, en].join(' ').toLowerCase().split(/\s+/));
  const tags = [...new Set(words.split(/\s+/))].filter(w => w && !known.has(w));
  return {id, name, en, category, mode: modes.get(id), tags, thumbnail: 'assets/styles/' + id + '.png'};
});
const categories = groups.filter(g => g.id !== 'all').map(g => ({
  ...g, count: styles.filter(s => s.category === g.id).length
}));
const catalog = {schemaVersion: 1, categories, styles};

function normalize(value) {
  return String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function exact(items, query, kind) {
  const key = normalize(query);
  const matches = items.filter(s => [s.id, s.name, s.en].some(v => v && normalize(v) === key));
  if (!matches.length) throw Error('找不到' + kind + '「' + key + '」，請查閱 styles.json。');
  if (matches.length > 1) throw Error(kind + '「' + key + '」有多個結果，請指定 ID ' + matches.map(s => s.id).join('、'));
  return matches[0];
}

function resolveStyle(query) {
  return exact(styles, query, '風格');
}

function selectCategory(query) {
  const {id} = exact(groups, query, '分類');
  return styles.filter(s => id === 'all' || s.category === id);
}

function searchStyles(query) {
  const ids = new Set(roll.findStyles('all', query));
  return styles.filter(s => ids.has(s.id));
}

module.exports = {catalog, resolveStyle, selectCategory, searchStyles};

if (require.main === module) {
  const args = process.argv.slice(2);
  const file = path.join(__dirname, '..', 'styles.json');
  // One line per entry keeps future recipe changes easy to review.
  const rows = entries => '[\n    ' + entries.map(e => JSON.stringify(e)).join(',\n    ') + '\n  ]';
  const json = '{\n  "schemaVersion": ' + catalog.schemaVersion +
    ',\n  "categories": ' + rows(categories) + ',\n  "styles": ' + rows(styles) + '\n}\n';
  if (!args.length) {
    fs.writeFileSync(file, json);
    console.log('已更新 styles.json，共 ' + styles.length + ' 款風格。');
  } else if (args.length === 1 && args[0] === '--check') {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== json) {
      console.error('styles.json 缺少或已過期，請執行 node tools/style-index.js 更新。');
      process.exitCode = 1;
    }
  } else {
    console.error('用法：node tools/style-index.js [--check]');
    process.exitCode = 1;
  }
}
