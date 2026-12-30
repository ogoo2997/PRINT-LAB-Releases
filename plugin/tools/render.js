'use strict';
const {catalog, resolveStyle} = require('./style-index');
const core = require('./render-core');
const {str, flag} = core;

const help = `PRINT LAB · 單張試印
  node tools/render.js --list [--category lite] [--search 像素]
  node tools/render.js --controls [--search glow]
  node tools/render.js input.png --style nightglow [-o output.png]
  node tools/render.js input.jpg --style 夜光抖色 --set glow=29 --save-style look.json
  node tools/render.js input.webp --style-file look.json -o result.jpg

--style         ID、中文或英文名稱，與 --style-file 二選一
--style-file    讀取 PRINT LAB 單一風格 JSON
--set           特效欄位=value，可重複指定不同欄位
--save-style    另存配合圖片、微調後的風格 JSON
--max-edge      試印前縮小長邊，不放大。預設維持原尺寸
--no-fit        停用「配合圖片」
-o, --output    新的 PNG 或 JPEG 檔名，預設在原圖旁加上風格 ID
成功時輸出 JSON。更多範例見 AI_USAGE.md。`;

async function main(args) {
  const opt = core.options(args, {list: flag, controls: flag, category: str, search: str, style: str,
    'style-file': str, 'save-style': str, set: {...str, multiple: true}});
  if (opt.help) return help;
  if (opt.controls) {
    if (Object.keys(opt).some(k => !['input', 'controls', 'search'].includes(k)))
      throw Error('--controls 僅能搭配 --search。');
    return {controls: core.controls(opt.search)};
  }
  if (opt.list) {
    if (Object.keys(opt).some(k => !['input', 'list', 'category', 'search'].includes(k)))
      throw Error('--list 僅能搭配 --category、--search。');
    return {...catalog, styles: core.select(opt.category, opt.search)};
  }
  if (opt.category || opt.search) throw Error('篩選風格請加 --list 或使用 contact-sheet.js。');
  if (Boolean(opt.style) === Boolean(opt['style-file'])) throw Error('請指定 --style 或 --style-file 其中一項。');
  const style = opt.style ? resolveStyle(opt.style) : core.styleFromFile(opt['style-file']);
  const output = core.outputPath(opt.input, style.id || 'custom', opt.output);
  const saved = opt['save-style'];
  if (saved && !/\.json$/i.test(saved)) throw Error('--save-style 需要 .json 檔名。');
  core.checkOutputs(saved ? [output, saved] : [output]);
  const sharp = core.imageLibrary();
  const picture = await core.readPicture(sharp, opt.input, opt['max-edge']);
  const item = core.settingsFor(picture, style, !opt['no-fit'], opt.set);
  const json = saved && core.exportStyle(item);
  const frame = core.render(picture, item);
  await core.writeImage(sharp, output, frame);
  if (saved) core.writeNew(saved, json);
  return {output, id: style.id || null, name: item.name, width: frame.width, height: frame.height,
    fit: !opt['no-fit'], styleFile: saved};
}

if (require.main === module) core.run(main);
