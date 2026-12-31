# PRINT LAB · AI 與命令列試印

收到「套用 PrintLab」、「幫我挑幾款」或「做一張濾鏡宮格」時，直接使用這裡的工具。AI 負責選風格，PRINT LAB 引擎實際處理像素。需要新照片時，先生成一張未套濾鏡的原圖，再用同一張圖做所有比較。全程可在 Photoshop 外執行。

## 第一次使用

使用完整的 GitHub 原始碼和 Node.js 24。在含有 `manifest.json` 的專案根目錄執行。安裝過且依賴沒變就可略過 `npm ci`。只有查詢清單和參數時不需安裝套件。

```sh
npm ci
node tools/render.js docs/color-source.png --style nightglow -o dist/sample.png
node tools/contact-sheet.js docs/color-source.png --category lite -o dist/sample-sheet.png
```

這兩個範例使用專案內的帆船測試圖。換成自己的照片時，把第一個路徑改成圖片位置。檔名含空格要加引號。輸出目錄會自動建立，已存在的檔案會保留，重跑請換輸出檔名。外掛的 CCX 只含 Photoshop 所需檔案。

## 從需求挑風格

1. 有指定名稱時，直接用精確 ID、中文或英文名稱。只知道感覺時，先查 [styles.json](styles.json) 的分類、標籤及縮圖，或執行下列查詢。索引包含 12 類、106 款，實際數目以當前引擎為準。
2. 「發光系列」用 `--category lite` 能精確取得 11 款。「找會發光的風格」可用 `--search 發光`，也會找到光學類的霓虹光暈。多個關鍵字用空格隔開，須全部符合。結果太少時拆成多次搜尋。
3. 描述比較抽象時，選幾款有差異的候選，先用宮格比較。每次記錄使用的 ID、是否配合圖片、手調參數及輸入尺寸。需要原始預設時不要自行加上微調。

```sh
node tools/render.js --list
node tools/render.js --list --category 發光
node tools/render.js --list --search "復古"
node tools/render.js --controls --search glow
```

| 想做的事 | 選擇方式 |
|---|---|
| 髮絲帶橘金色，陰影有藍紫像素 | `--style nightglow` |
| 保留照片原有色彩的發光圓點 | `--style lampwall` |
| 比較復古印刷和底片 | `--styles "postcard,misprint,expired,bwfilm,instant"` |
| 比較像素方格和點陣 | `--category pixel`，只要針式與翻點可加 `--search 點陣` |
| 比較不同手繪效果 | `--category art` |
| 重做上一張圖的精確設定 | 同一原圖加 `--style-file`，使用相同的縮圖尺寸與引擎版本 |

## 單張圖與可重現設定

```sh
node tools/render.js "photo.png" --style 夜光抖色
node tools/render.js "photo.png" --style "Night Dither" --set glow=29 --set glowLevel=145 --set glowRadius=13 --set fxGamma=92 --set fxWhite=245 --save-style dist/dusk.json -o dist/dusk.png
node tools/render.js "photo.png" --style-file dist/dusk.json -o dist/replay.png
```

預設輸出 `photo-nightglow.png`，讀取自訂檔時則為 `photo-custom.png`。`--style` 和 `--style-file` 擇一。預設比照面板開啟「配合圖片」，內建配方會隨尺寸和明暗調整。匯入的單一風格 JSON 保留原有色調，只調整尺寸。加 `--no-fit` 會保留原本的值。

`--set` 在配合圖片後才套用，限「特效」的欄位。用 `--controls` 查 `key`、數字範圍 `lo` 和 `hi` 或選單 `choices`。選單用每組第一個值，例如 `--set lite=led --set liteSize=77`。先啟用相關特效再調整細節，白點要大於黑點。`--save-style` 儲存最後的單一風格 JSON，可供 PRINT LAB 面板匯入。

## 宮格和批次匯出

```sh
node tools/contact-sheet.js photo.png --category lite
node tools/contact-sheet.js photo.png --category 發光 --export-dir dist/proofs --columns 3 --tile-width 720 -o dist/glow.jpg
node tools/contact-sheet.js photo.png --styles "老明信片,藍曬,漫畫網點,水彩,夜光抖色" -o dist/compare.png
node tools/contact-sheet.js photo.png --category all --columns 7 --max-edge 640 --tile-width 240 --lang en -o dist/all.jpg
```

- 用 `--category` 或 `--search` 依面板順序選取，也可以合用。改用 `--styles` 時依清單排列，不接受重複風格。指定 `--category all` 可選全部。
- 預設原圖為 00，風格從 01 開始。加 `--no-original` 可隱藏原圖。預設 3 欄、單格寬 480 px。可設 1–98 欄及 96–4096 px。整張圖最多 6400 萬像素、單邊最多 32000 px，必要時縮小格子並保持比例。
- `--tile-width` 只影響排版。加 `--export-dir` 會另存每款 PNG，以風格 ID 命名。兩個指令都能用 `--max-edge` 在試印前縮小原圖，適合大量初選。這會改變試印和各張匯出的尺寸，定稿時可移除此選項重跑。
- 預設使用繁體中文標籤。若環境沒有中文字型，安裝思源黑體或 Noto Sans CJK TC，或使用 `--lang en`。
- 只指定分類時，預設輸出名如 `photo-lite-sheet.png`，其他選法預設 `photo-sheet.png`。

## 輸入、輸出和確認

讀取本機靜態 PNG、JPEG 或 WebP，解碼上限為 6400 萬像素。按 EXIF 方向轉正，轉成 8 位元 sRGB。試印保留來源透明度對油墨的影響，合成在風格紙張上。原圖比較格以白底呈現透明區。輸出是平面 PNG 或 JPEG，沒有 Photoshop 可編輯圖層。需要逐像素比較時用 PNG。

成功時標準輸出為一份 JSON。查詢看 `styles` 或 `controls`，單張看 `output`、`width`、`height`、`id` 及選填的 `styleFile`。宮格另有 `columns`、`rows`、依顯示順序排列的 `tiles` 和獨立成品路徑 `exports`。用 `--help` 看純文字用法。失敗時會在標準錯誤輸出說明並傳回非零結束碼。批次若中斷，先前寫完的成品仍會保留。

交付前檢查輸出檔、張數與名稱，打開宮格確認文字、曝光和構圖。只讀得到 GitHub 文件時，可以提供可執行的指令，請勿宣稱已渲染。試印完成後也要區分命令列測試與 Photoshop 實機驗收。

## 維護

[風格索引產生器](tools/style-index.js)使用 [引擎的風格庫](engine/random.js)，不要手改索引。配方或名稱變動後執行 `npm run styles`、`node tools/style-index.js --check` 和 `npm test`。兩個指令與面板縮圖工具共用[試印流程](tools/recipe-proof.js)，紙紋取自專案內的 `assets/paper`。完整檢查見 [README](README.md#測試和打包)。
