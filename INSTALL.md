# PRINT LAB ｜ 安裝與第一次試印

[試印圖鑑](https://ogoo2997.github.io/PRINT-LAB-Releases/) · [English](#english)

**v0.6.183 RC 4 的安裝檔尚未開放下載。** 以下步驟供發布後使用。瀏覽試印圖鑑不必安裝外掛。

## 準備文件

- 請自備桌面版 Photoshop。外掛標示的最低版本為 25.0，實測相容版本請以發布說明為準。
- 先另存一份 PSD 副本。使用 RGB、每色版 8 位元，畫布最多 2,400 萬像素，例如 6,000 × 4,000。暫不支援含工作區域的文件。

## 安裝與試印

1. 發布後，按兩下官方提供的 `.ccx` 安裝檔，依 Creative Cloud 提示安裝。重新開啟 Photoshop，選擇「增效模組 → PRINT LAB」。
2. 選取單一像素、文字、形狀圖層或智慧型物件，按「讀取圖層」。要試印多個圖層的合成效果，請先製作合併副本，再讀取該副本。
3. 選「漫畫網點」，點紙色色塊，試試「新聞紙」。等預覽更新後按「快速套用」，成品會出現在新圖層。切換新圖層的眼睛圖示即可比較原圖，或用 Photoshop 的「復原」撤銷這次輸出。

換圖層或修改來源後，請再按一次「讀取圖層」。旁邊的語言按鈕可切換繁體中文、English、日本語與 한국어。

## 備份、更新與移除

更新、換機或移除前，先儲存文件。逐一載入要保留的收藏或設定槽，按「匯出目前風格」，每款另存一個 JSON。風格檔只含設定，請另外備份圖片和 PSD。

更新時依新版發布說明操作。若要移除，請在 Creative Cloud 中解除安裝 PRINT LAB。重新安裝後，可用「匯入風格檔」載入 JSON，再按「收藏」保存。

[回報問題](https://github.com/ogoo2997/PRINT-LAB-Releases/issues) 時請附上系統、Photoshop 與外掛版本、操作步驟和錯誤訊息。回報內容公開，請先遮住截圖中的私人資料。

---

## English

**The v0.6.183 RC 4 installer is not yet available.** These instructions are for use after release. You can [browse the gallery](https://ogoo2997.github.io/PRINT-LAB-Releases/) without installing the plugin.

### Prepare your document

- You’ll need desktop Photoshop. The plugin specifies 25.0 as its minimum version. Check the release notes for tested versions.
- Save a copy of your PSD. Use RGB, 8 bits per channel, and a canvas of up to 24 million pixels, such as 6,000 × 4,000. Documents with artboards are currently unsupported.

### Install and make a first print

1. Once released, double-click the official `.ccx` file and follow the Creative Cloud prompts. Restart Photoshop and choose **Plugins → PRINT LAB**.
2. Select a single pixel, text or shape layer, or a Smart Object. Click **Read Layer**. To print several layers together, make a merged copy and select that copy first.
3. Choose **Comic Pop**, click the paper swatch and try **Newsprint**. Once the preview updates, click **Quick Apply**. Toggle the new layer’s visibility to compare it with the original, or use Photoshop’s **Undo** to remove the last print.

Click **Read Layer** again after editing the source or switching layers. The language button beside it lets you choose Traditional Chinese, English, Japanese or Korean.

### Back up, update or uninstall

Before updating, switching computers or uninstalling, save your documents. Load each saved look or settings slot you want to keep and click **Export**. Save each as a separate JSON file. Style files contain settings only, so back up your images and PSDs separately.

For updates, follow the new release notes. To remove PRINT LAB, uninstall it in Creative Cloud. After reinstalling, use **Import** to load each JSON file and **Save** to keep the look.

When [reporting an issue](https://github.com/ogoo2997/PRINT-LAB-Releases/issues), include your operating system, Photoshop and plugin versions, steps to reproduce the issue and the error message. Reports are public. Hide private details in screenshots before posting.
