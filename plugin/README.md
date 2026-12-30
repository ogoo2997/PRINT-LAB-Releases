# PRINT LAB 原始碼

[English](#english)

這裡是 PRINT LAB v0.6.184 Alpha 1 的原始碼，比首頁提供下載的 v0.6.183 RC 4 新，還沒有在 Photoshop 裡測過。只想使用外掛的話，請到[首頁](../README.md)下載安裝檔。

## 在 Photoshop 裡執行

1. 安裝桌面版 Photoshop 25.0 以上和 Adobe UXP Developer Tool（UDT）。
2. 在 UDT 按 **Add Plugin**，選這個資料夾裡的 `manifest.json`。
3. 按 **Load**，在 Photoshop 開啟「增效模組 → PRINT LAB」。

已經安裝過正式的安裝檔時，請先移除，因為兩者的外掛編號相同。

## 修改

- `engine/`：網版、特效和隨機風格的運算。
- `host/`：讀取圖層和寫回 Photoshop。
- `lang/terms.txt`：四種語言的面板文字。
- `assets/`、`icons/`：紙紋、風格縮圖和圖示。
- `main.js`、`index.html`：外掛實際載入的檔案。改完 `engine/`、`host/` 或 `lang/` 之後，執行 `node tools/embed.js` 更新 `main.js`。`host/photoshop.js` 要自己同步到 `main.js`。

## 測試和打包

需要 Node.js 22 以上，不用安裝其他套件。

```
for f in tests/*.test.js; do node "$f" || break; done
node tools/package.js --id your.plugin.id
```

不開 Photoshop 也能用命令列試印，做法見 [AI_USAGE.md](AI_USAGE.md)。這些試印工具要先執行 `npm ci`。

打包結果在 `dist/`。要分享改過的版本時，請換成自己的外掛編號，免得蓋掉別人安裝的 PRINT LAB。

## 授權

這個資料夾裡的全部檔案都採用 [MIT 授權](LICENSE)，包含程式、紙紋、縮圖和圖示。可以使用、修改、轉傳，也可以商用，只要保留著作權和授權聲明。

---

## English

This folder holds the source code of PRINT LAB v0.6.184 Alpha 1. It is newer than the v0.6.183 RC 4 installer on the home page and has not been tested in Photoshop yet. If you only want to use the plugin, download the installer from the [home page](../README.md#english).

### Run it in Photoshop

1. Install Photoshop desktop 25.0 or later and the Adobe UXP Developer Tool (UDT).
2. In UDT, click **Add Plugin** and choose `manifest.json` in this folder.
3. Click **Load**, then open **Plugins → PRINT LAB** in Photoshop.

If you have the released installer installed, uninstall it first, because both use the same plugin ID.

### Change it

- `engine/`: screens, effects and random styles.
- `host/`: reads layers from Photoshop and writes them back.
- `lang/terms.txt`: panel text in four languages.
- `assets/`, `icons/`: paper textures, style thumbnails and icons.
- `main.js`, `index.html`: the files the plugin loads. After you change `engine/` or `lang/`, run `node tools/embed.js` to update `main.js`. Copy changes in `host/photoshop.js` into `main.js` by hand.

### Test and package

You need Node.js 22 or later and no other packages.

```
for f in tests/*.test.js; do node "$f" || break; done
node tools/package.js --id your.plugin.id
```

You can also make proofs from the command line without Photoshop. See [AI_USAGE.md](AI_USAGE.md) (in Traditional Chinese). Those tools need `npm ci` first.

The package is written to `dist/`. If you share a modified version, use your own plugin ID so that it does not replace someone's copy of PRINT LAB.

### License

Everything in this folder is under the [MIT License](LICENSE), including the code, paper textures, thumbnails and icons. You may use, modify, share and sell it, as long as you keep the copyright and license notice.
