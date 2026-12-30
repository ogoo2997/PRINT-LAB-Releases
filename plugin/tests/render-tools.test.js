'use strict';
// Exercise the public commands outside the repo, with no Photoshop or personal files.
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');
const engine = require('../engine/halftone'), roll = require('../engine/random')(engine);
const proof = require('./fixtures/recipe-proof');
const core = require('../tools/render-core');
const render = require.resolve('../tools/render'), sheet = require.resolve('../tools/contact-sheet');
const ids = entries => entries.map(s => s.id);

async function test(dir) {
  const opts = {cwd: dir, encoding: 'utf8'};
  const run = (...args) => JSON.parse(execFileSync(process.execPath, args, opts));
  const reject = (...args) => {
    const result = spawnSync(process.execPath, args, opts);
    assert.ifError(result.error);
    assert.ok(result.status > 0 && result.stderr.trim(), 'Expected an error for ' + args.join(' '));
  };
  const lite = roll.findStyles('lite');
  assert.deepEqual(ids(run(render, '--list').styles), ids(roll.recipes));
  assert.deepEqual(ids(run(render, '--list', '--category', 'lite').styles), lite);
  assert.deepEqual(ids(run(render, '--list', '--search', '像素').styles), roll.findStyles('all', '像素'));
  const glow = run(render, '--controls', '--search', '光暈').controls.find(c => c.key === 'glow');
  assert.deepEqual([glow.lo, glow.hi], [0, 100]);
  // This part runs on the repo's dependency-free CI job too.
  const source = {width: 64, height: 48, mode: 'layer', alpha: new Uint8Array(64*48).fill(255),
    luma: Uint8Array.from({length: 64*48}, (_, i) => (i*3) % 256)};
  const picture = {src: source, stats: roll.pictureStats(source)};
  for (const r of roll.recipes) {
    const item = core.settingsFor(picture, r, true);
    assert.equal(JSON.parse(core.exportStyle(item)).name, r.name);
    assert.equal(core.render(picture, item).data.length, source.luma.length * 3, r.id);
  }
  const gradient = {name: '漸層', mode: 'gradient', state: engine.gradientSettings({grain: 20})};
  const map = core.settingsFor(picture, gradient, true);
  assert.ok(core.render(picture, map).data.equals(engine.renderGradient(source, gradient.state).data));
  try { require.resolve('sharp'); }
  catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND' || process.argv.includes('--require-sharp')) throw err;
    return console.log('PASS CLI catalog. SKIP image tests (install with npm ci, then run npm test).');
  }
  const sharp = require('sharp');
  const file = name => path.join(dir, name);
  const pixels = name => sharp(file(name)).removeAlpha().raw().toBuffer();
  const width = 128, height = 96, n = width * height, data = Buffer.alloc(3 * n);
  const luma = new Uint8Array(n), alpha = new Uint8Array(n).fill(255);
  for (let i = 0; i < n; i++) {
    const x = i % width, y = Math.floor(i / width);
    data[3*i] = x * 2; data[3*i+1] = y * 2; data[3*i+2] = (x + y) % 64;
    luma[i] = Math.round(.2126 * data[3*i] + .7152 * data[3*i+1] + .0722 * data[3*i+2]);
  }
  const src = {mode: 'layer', width, height, alpha, luma, color: {left: 0, top: 0, width, height, data}};
  const input = '測試 photo.png', standard = '測試 photo-nightglow.png';
  await sharp(data, {raw: {width, height, channels: 3}}).png().toFile(file(input));
  const ref = roll.fitItem(roll.recipeItem('nightglow'), roll.pictureStats(src));
  run(render, input, '--style', 'nightglow');
  assert.ok((await pixels(standard)).equals(proof(engine, ref, src).data), 'Fitted nightglow');
  run(render, input, '--style', '老明信片', '--no-fit', '--output', 'paper.png');
  assert.ok((await pixels('paper.png')).equals(proof(engine, roll.recipeItem('postcard'), src).data), 'Paper and no fit');

  run(render, input, '--style', 'Night Dither', '--set', 'glow=29', '--save-style', 'tuned.json', '--output', 'tuned.png');
  const saved = roll.readStyle(fs.readFileSync(file('tuned.json'), 'utf8'), require('../engine/effects')());
  assert.equal(roll.fxOf(saved.mode, saved.state).glow, 29);
  run(render, input, '--style-file', 'tuned.json', '--output', 'again.png');
  assert.ok((await pixels('again.png')).equals(await pixels('tuned.png')), 'Style round trip');
  assert.ok(!(await pixels('again.png')).equals(await pixels(standard)), 'Overrides affect the proof');

  const grid = run(sheet, input, '--category', 'lite', '--columns', '3', '--tile-width', '128', '--output', 'grid.png', '--lang', 'en', '--export-dir', 'proofs');
  assert.deepEqual(ids(grid.tiles), ['original', ...lite]);
  assert.deepEqual([grid.columns, grid.rows], [3, Math.ceil((lite.length + 1) / 3)]);
  const meta = await sharp(file('grid.png')).metadata();
  assert.deepEqual([grid.width, grid.height], [meta.width, meta.height]);
  for (const name of lite) assert.ok(fs.existsSync(file('proofs/' + name + '.png')));
  assert.ok((await pixels('proofs/nightglow.png')).equals(await pixels(standard)));
  const pair = run(sheet, input, '--styles', 'pulse,lamps', '--columns', '2', '--no-original', '--output', 'pair.png');
  assert.deepEqual(ids(pair.tiles), ['pulse', 'lamps']);
  await sharp(data, {raw: {width, height, channels: 3}}).withMetadata({orientation: 6}).jpeg().toFile(file('rotate.jpg'));
  const turned = run(render, 'rotate.jpg', '--style', 'zine', '--max-edge', '80', '-o', 'upright.jpg');
  assert.deepEqual([turned.width, turned.height], [60, 80]);
  const transparent = sharp({create: {width: 9, height: 14, channels: 4, background: '#00000000'}});
  await transparent.png().toFile(file('empty.png'));
  reject(render, 'empty.png', '--style', 'pulse');

  const before = fs.readFileSync(file(standard));
  reject(render, input, '--style', 'pulse', '--output', standard);
  reject(render, input, '--style', 'pulse', '--output', input);
  assert.deepEqual(fs.readFileSync(file(standard)), before);
  assert.deepEqual(await pixels(input), data);
  for (const args of [['--style', 'not-a-recipe'], ['--style', 'lamps', '--bogus'],
    ['--style', 'lamps', '--set', 'unknownControl=1'], ['--style', 'lamps', '--set', 'glow=101'],
    ['--style', 'postcard', '--set', 'liteSize=77'],
    ['--style', 'lamps', '--set', 'fxBlack=150', '--set', 'fxWhite=150']]) {
    reject(render, input, ...args, '--output', 'rejected.png');
    assert.ok(!fs.existsSync(file('rejected.png')));
  }
  reject(sheet, input, '--category', 'lite', '--columns', '0');
  reject(sheet, input, '--styles', 'pulse,粉紅脈衝');
  reject(sheet, input, '--category', 'not-a-category');
  console.log('PASS CLI catalog, proof pixels, paper, style round trip, sheet order and output protection');
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'print-lab-cli-'));
test(temp).finally(() => fs.rmSync(temp, {recursive: true, force: true}))
  .catch(err => { console.error(err); process.exitCode = 1; });
