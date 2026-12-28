'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n').trim();
const main = read('main.js');

function between(start, end) {
  const i = main.indexOf(start);
  const j = main.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, 'Missing main.js boundaries: ' + start + ' / ' + end);
  return main.slice(i + start.length, j).trim();
}
assert.equal(between('const engine=(function(){', '\n})();'),
  read('engine/halftone.js').replace('module.exports=', 'return '));
console.log('PASS embedded engine matches the standalone module');
const connect = between('const $=id=>document.getElementById(id);', 'const engine=(function(){');
const host = between('\n})();', 'let host=null;');
assert.equal(["'use strict';", connect, host, 'module.exports=createHost();'].join('\n'), read('host/photoshop.js'));
console.log('PASS embedded connect and host match the standalone module');
{
  const start='const createRandom=(function(){',i=main.indexOf(start),j=main.indexOf('\n})();\nconst roll=createRandom(engine);',i);
  assert(i>=0&&j>i,'Missing embedded random tools');
  assert.equal(main.slice(i+start.length,j).trim(),read('engine/random.js').replace('module.exports=','return '));
  console.log('PASS embedded random tools match the standalone module');
}
{
  const start='const createEffects=(function(){',i=main.indexOf(start),j=main.indexOf('\n})();\nconst stage=createEffects();',i);
  assert(i>=0&&j>i,'Missing embedded picture effects');
  assert.equal(main.slice(i+start.length,j).trim(),read('engine/effects.js').replace('module.exports=','return '));
  console.log('PASS embedded picture effects match the standalone module');
}
