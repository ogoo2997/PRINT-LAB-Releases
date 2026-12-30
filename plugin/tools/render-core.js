'use strict';
// The two commands share source conversion, style fitting and proof output.
// Reading the catalog or asking for --help never loads native image libraries.
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const engine = require('../engine/halftone');
const roll = require('../engine/random')(engine);
const stage = require('../engine/effects')();
const proof = require('./recipe-proof');
const plugin = require('../manifest.json').version;
const {catalog, searchStyles, selectCategory} = require('./style-index');

const str = {type: 'string'}, flag = {type: 'boolean'};
function options(args, extra) {
  const {values, positionals, tokens} = parseArgs({
    args, allowPositionals: true, tokens: true,
    options: {help: {...flag, short: 'h'}, output: {...str, short: 'o'},
      'no-fit': flag, 'max-edge': str, ...extra}
  });
  const seen = new Set();
  for (const t of tokens) {
    if (t.kind !== 'option') continue;
    if (seen.has(t.name) && !extra[t.name]?.multiple) throw Error('請勿重複指定 --' + t.name);
    if (typeof t.value === 'string' && !t.value.trim()) throw Error('--' + t.name + ' 不可留空。');
    seen.add(t.name);
  }
  if (!values.help && positionals.length !== (values.list || values.controls ? 0 : 1))
    throw Error('請提供一張本機圖片。查詢風格時用 --list，不要附圖。用 --help 看範例。');
  return {input: positionals[0], ...values};
}

function integer(value, name, min, max) {
  if (!/^\d+$/.test(value) || +value < min || +value > max)
    throw Error('--' + name + ' 必須是 ' + min + ' 到 ' + max + ' 的整數。');
  return Number(value);
}

function select(category, search) {
  let entries = category ? selectCategory(category) : catalog.styles;
  if (search) {
    const found = new Set(searchStyles(search).map(s => s.id));
    entries = entries.filter(s => found.has(s.id));
  }
  return entries;
}

// Use the same labels, ranges and option IDs as the panel.
function controls(query = '') {
  const term = query.normalize('NFKC').trim().toLowerCase();
  return stage.controls.filter(c =>
    [c.key, c.group, c.label].some(value => value.toLowerCase().includes(term))
  ).map(c => ({...c, value: stage.defaults[c.key]}));
}

function imageLibrary() {
  try { return require('sharp'); }
  catch (err) { throw Error('請在 PRINT LAB 根目錄執行 npm ci 安裝 sharp。\n' + err.message); }
}

// libpng can expose only the default frame of an APNG. The animation
// control chunk, if present, must precede the first image payload.
function animatedPng(file) {
  const fd = fs.openSync(file, 'r'), header = Buffer.alloc(8);
  try {
    let pos = 8;
    while (fs.readSync(fd, header, 0, 8, pos) === 8) {
      const type = header.toString('ascii', 4);
      if (type === 'acTL') return true;
      if (type === 'IDAT' || type === 'IEND') break;
      pos += header.readUInt32BE(0) + 12;
    }
    return false;
  } finally { fs.closeSync(fd); }
}

async function readPicture(sharp, input, maxEdge) {
  const pipeline = sharp(input, {limitInputPixels: 64000000});
  const meta = await pipeline.metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages || 1) > 1 ||
      (meta.format === 'png' && animatedPng(input)))
    throw Error('請使用靜態 PNG、JPEG 或 WebP 圖片。');
  pipeline.autoOrient().toColourspace('srgb').ensureAlpha();
  if (maxEdge) {
    const max = integer(maxEdge, 'max-edge', 1, 32000);
    pipeline.resize(max, max, {fit: 'inside', withoutEnlargement: true});
  }
  const {data, info: {width, height}} = await pipeline.raw().toBuffer({resolveWithObject: true});
  const n = width * height, luma = new Uint8Array(n), alpha = new Uint8Array(n);
  const rgb = Buffer.alloc(3 * n);
  let visible = false, chromatic = false;
  // Match host/photoshop.js. Unseen pixels never influence tone statistics.
  for (let i = 0, j = 0, k = 0; i < n; i++, j += 4, k += 3) {
    alpha[i] = data[j + 3];
    if (!alpha[i]) continue;
    visible = true;
    const r = rgb[k] = data[j], g = rgb[k + 1] = data[j + 1], b = rgb[k + 2] = data[j + 2];
    luma[i] = Math.round(.2126 * r + .7152 * g + .0722 * b);
    if (r !== g || g !== b) chromatic = true;
  }
  if (!visible) throw Error('圖片沒有可見像素。');
  const src = {mode: 'layer', width, height, luma, alpha};
  if (chromatic) src.color = {left: 0, top: 0, width, height, data: rgb};
  return {src, stats: roll.pictureStats(src)};
}

function styleFromFile(file) {
  if (fs.statSync(file).size > 800000) throw Error('風格檔過大。');
  return roll.readStyle(fs.readFileSync(file, 'utf8'), stage);
}

function settingsFor(picture, style, fit, changes = []) {
  let item = style.id ? roll.recipeItem(style.id) : style;
  const zoom = roll.pictureZoom(picture.stats);
  // Like fitted() in the panel, files keep their saved tones. Presets adapt
  // both scale and tone. Manual adjustments are deliberately applied last.
  if (fit) item = item.fileZoom ? roll.rescale(item, zoom / item.fileZoom) : roll.fitItem(item, picture.stats);
  const fx = {...roll.fxOf(item.mode, item.state)};
  const changed = new Set();
  for (const change of changes) {
    const split = change.indexOf('='), key = change.slice(0, split), raw = change.slice(split + 1);
    if (split < 1 || !Object.hasOwn(stage.defaults, key)) throw Error('不認得特效參數 ' + change);
    if (changed.has(key)) throw Error('特效參數重複指定 ' + key);
    changed.add(key);
    const value = typeof stage.defaults[key] === 'number' ? Number(raw) : raw;
    if (!raw.trim() || stage.settings({[key]: value})[key] !== value)
      throw Error('特效參數的值無效或超出範圍 ' + change);
    fx[key] = value;
  }
  const settings = stage.settings(fx), compact = stage.compact(settings);
  if (settings.fxWhite <= settings.fxBlack) throw Error('白點 fxWhite 必須大於黑點 fxBlack。');
  for (const c of stage.controls) {
    if (changed.has(c.key) && settings[c.key] !== stage.defaults[c.key] &&
        (!compact || !stage.shown(c, settings))) throw Error('請先啟用 ' + c.key + ' 所屬的特效。');
  }
  const state = roll.withFx(item.mode, item.state, compact);
  const paper = item.paper || {hex: '#FFFFFF', stock: null, strength: 0, scale: 100};
  // A saved style describes this proof at this size, even with --no-fit.
  return {...item, state, paper, zoom};
}

function exportStyle(item) {
  const json = roll.writeStyle(item, {zoom: item.zoom, plugin});
  roll.readStyle(json, stage);
  return json + '\n';
}

function render(picture, item) {
  const {data, width, height} = proof(engine, item, picture.src);
  return {data: Buffer.from(data.buffer, data.byteOffset, data.byteLength), width, height};
}

function outputPath(input, suffix, output) {
  const {dir, name} = path.parse(input);
  const file = output || path.join(dir, name + '-' + suffix + '.png');
  if (!/\.(png|jpe?g)$/i.test(file)) throw Error('輸出檔請使用 .png、.jpg 或 .jpeg。');
  return file;
}

function checkOutputs(files) {
  const seen = new Set();
  for (const file of files) {
    const resolved = path.resolve(file);
    if (seen.has(resolved) || fs.existsSync(resolved)) throw Error('不覆寫已存在或重複的檔案，請換個檔名 ' + file);
    seen.add(resolved);
  }
}

function writeNew(file, bytes) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, bytes, {flag: 'wx'});
}

async function writeImage(sharp, file, frame) {
  const {data, width, height} = frame;
  const image = sharp(data, {raw: {width, height, channels: 3}});
  const bytes = /\.png$/i.test(file) ? await image.png().toBuffer() :
    await image.jpeg({quality: 96, chromaSubsampling: '4:4:4'}).toBuffer();
  writeNew(file, bytes);
}

function run(main) {
  main(process.argv.slice(2)).then(result => {
    console.log(typeof result === 'string' ? result : JSON.stringify(result));
  }).catch(err => {
    console.error('PRINT LAB · ' + err.message);
    process.exitCode = 1;
  });
}

module.exports = {options, str, flag, integer, select, controls, imageLibrary, readPicture, styleFromFile,
  settingsFor, exportStyle, render, outputPath, checkOutputs, writeNew, writeImage, run};
