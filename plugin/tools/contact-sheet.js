'use strict';
const path = require('node:path');
const {catalog, resolveStyle} = require('./style-index');
const {composeSheet} = require('./sheet-layout');
const core = require('./render-core');
const {str, flag} = core;

const help = `PRINT LAB · 批次試印與宮格
  node tools/contact-sheet.js input.png --category lite
  node tools/contact-sheet.js input.jpg --styles "夜光抖色,彩色燈牆" --columns 3 -o sheet.jpg
  node tools/contact-sheet.js input.png --search 復古 --max-edge 960 --export-dir proofs

--category      類別 ID 或中文名，all 選全部。可搭配 --search 縮小範圍
--search        關鍵字搜尋，空格分隔的條件須全部符合
--styles        依指定順序排列，用逗號分隔 ID 或名稱，不能搭配分類和搜尋
--columns       欄數，預設 3
--tile-width    單格圖片寬度，預設 480 px
--no-original   不加入原圖
--lang          zh 繁中或 en 英文，預設 zh
--export-dir    同時將每款另存 PNG
--max-edge      試印前縮小長邊，不放大。預設維持原尺寸
--no-fit        停用「配合圖片」
-o, --output    新的 PNG 或 JPEG 檔名，預設放在原圖旁`;

function selection(opt) {
  if (opt.styles) {
    if (opt.category || opt.search) throw Error('--styles 不可和 --category、--search 並用。');
    const list = opt.styles.split(/[,，、]/).map(resolveStyle);
    if (new Set(list.map(s => s.id)).size !== list.length) throw Error('風格清單有重複項目。');
    return list;
  }
  if (!opt.category && !opt.search) throw Error('請指定 --category、--search 或 --styles，全部用 --category all。');
  const list = core.select(opt.category, opt.search);
  if (!list.length) throw Error('沒有符合的風格，請調整搜尋條件。');
  return list;
}

async function main(args) {
  const opt = core.options(args, {category: str, search: str, styles: str, columns: str,
    'tile-width': str, 'no-original': flag, lang: str, 'export-dir': str});
  if (opt.help) return help;
  const styles = selection(opt);
  const group = opt.category && !opt.search && catalog.categories.find(g => g.id === styles[0].category &&
    styles.every(s => s.category === g.id));
  const language = opt.lang || 'zh';
  if (!['zh', 'en'].includes(language)) throw Error('--lang 請用 zh 或 en。');
  const title = language === 'en' ? 'Style comparison' : group ? group.name + '濾鏡' : '風格比較';
  const output = core.outputPath(opt.input, group ? group.id + '-sheet' : 'sheet', opt.output);
  const count = styles.length + (opt['no-original'] ? 0 : 1);
  const columns = Math.min(count, core.integer(opt.columns || '3', 'columns', 1, 98));
  const tileWidth = core.integer(opt['tile-width'] || '480', 'tile-width', 96, 4096);
  const exports = opt['export-dir'] ? styles.map(s => path.join(opt['export-dir'], s.id + '.png')) : [];
  core.checkOutputs([output, ...exports]);

  const sharp = core.imageLibrary();
  const picture = await core.readPicture(sharp, opt.input, opt['max-edge']);
  const {width, height, alpha, luma, color} = picture.src;
  const tiles = [];
  // Hold only the reduced views. Changing the grid size must never change
  // the halftone spacing or the pixels in the separately exported proofs.
  const edge = Math.min(tileWidth, Math.floor(Math.sqrt(48000000 / count / Math.min(3, height / width))));
  async function add(style, data) {
    const thumb = await sharp(data, {raw: {width, height, channels: 3}})
      .resize(edge, 3 * edge, {fit: 'inside', withoutEnlargement: true})
      .raw().toBuffer({resolveWithObject: true});
    tiles.push({id: style.id, name: style.name, en: style.en, data: thumb.data,
      width: thumb.info.width, height: thumb.info.height});
  }
  if (!opt['no-original']) {
    const original = Buffer.alloc(width * height * 3);
    for (let i = 0, j = 0; i < alpha.length; i++) {
      for (let c = 0; c < 3; c++, j++) {
        const value = color ? color.data[j] : luma[i];
        original[j] = Math.round(255 + (value - 255) * alpha[i] / 255);
      }
    }
    await add({id: 'original', name: '原圖', en: 'Original'}, original);
  }
  for (const [i, style] of styles.entries()) {
    const item = core.settingsFor(picture, style, !opt['no-fit']);
    const frame = core.render(picture, item);
    if (exports[i]) await core.writeImage(sharp, exports[i], frame);
    await add(style, frame.data);
  }
  const sheet = await composeSheet({sharp, tiles, columns, tileWidth, language, title});
  const file = /\.png$/i.test(output) ? sheet.data :
    await sharp(sheet.data).jpeg({quality: 96, chromaSubsampling: '4:4:4'}).toBuffer();
  core.writeNew(output, file);
  return {output, width: sheet.width, height: sheet.height, columns, rows: sheet.rows,
    tiles: tiles.map(({id, name, en}) => ({id, name, en})), exports};
}

if (require.main === module) core.run(main);
