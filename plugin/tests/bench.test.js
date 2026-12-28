'use strict';
const assert=require('node:assert/strict');
const bench=require('../tools/bench.js');
const report=bench.run(.02,1);
assert.deepEqual(report.results.map(r=>r.name),bench.cases);
assert(report.results.every(r=>Number.isFinite(r.ms)&&r.ms>=0));
assert(report.width*report.height>15000&&report.width*report.height<25000);
console.log('PASS benchmark runs every engine case on a tiny source');
