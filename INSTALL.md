# PRINT LAB ｜ Photoshop 安裝與第一次試印

**[直接使用線上編輯器](https://ogoo2997.github.io/PRINT-LAB-Releases/)**，免安裝。下列步驟適用於需要在 Photoshop 圖層上製版的使用者。

[試印圖鑑](https://ogoo2997.github.io/PRINT-LAB-Releases/gallery.html?lang=zh#gallery) · [English](#english) · [日本語](#日本語) · [한국어](#한국어)

**[下載 PRINT LAB v0.6.188 Alpha 1（.ccx，12.8 MB）](https://github.com/ogoo2997/PRINT-LAB-Releases/releases/download/v0.6.188-alpha1/studio.printlab.alpha_PS.ccx)**

**這一版尚未在 Photoshop 裡實測，請先用文件副本試印。** 瀏覽試印圖鑑不必安裝外掛。若要更新舊版，請先匯出收藏與設定槽。

## 準備文件

- 請準備桌面版 Photoshop 25.0 以上與 Creative Cloud 桌面應用程式。
- 先另存一份 PSD 副本。使用 RGB、每色版 8 位元，畫布最多 2,400 萬像素，例如 6,000 × 4,000。暫不支援含工作區域的文件。

## 安裝與試印

1. 按兩下下載的 `studio.printlab.alpha_PS.ccx`，看到 Creative Cloud 的警告時先[確認來源](#安裝時出現警告)，再按「安裝」。重新開啟 Photoshop，選擇「增效模組 → PRINT LAB」。
2. 選取像素、文字、形狀圖層、智慧型物件或群組，按「讀取圖層」。同時選取幾個圖層，就會用合成後的樣子試印。如果讀取失敗，請先製作合併副本，再讀取該副本。
3. 選「漫畫網點」，再到「調整 → 紙張」點色塊，試試「新聞紙」。等預覽更新後按「快速套用」，成品會出現在新圖層。切換新圖層的眼睛圖示即可比較原圖，或用 Photoshop 的「復原」撤銷這次輸出。

換圖層或修改來源後，請再按一次「讀取圖層」。旁邊的語言按鈕可切換繁體中文、English、日本語與 한국어。

## 安裝時出現警告

Creative Cloud 會先提醒你，這個外掛不是來自 Creative Cloud Marketplace。PRINT LAB 目前從 GitHub 發行，沒有經過 Adobe 審查，所以會出現這個警告。畫面上的文字會因 Creative Cloud 的版本和語言而不同。按「安裝」前，請確認：

- 檔案是從 [PRINT LAB 官方下載頁](https://github.com/ogoo2997/PRINT-LAB-Releases/releases) 下載的。如果檔案是別人轉傳的，請先核對 SHA-256。改過的版本會對不上，只安裝你信任的人提供的版本。
- 檔名是 `studio.printlab.alpha_PS.ccx`。
- 想確認檔案沒有被改過，可以核對 SHA-256，正確的值在本頁最下方。Windows 在 PowerShell 輸入 `Get-FileHash .\studio.printlab.alpha_PS.ccx`，Mac 在終端機輸入 `shasum -a 256 studio.printlab.alpha_PS.ccx`。

不確定檔案來源時，請先不要安裝，回到官方下載頁重新下載。

**下載的檔案變成 .bin：** 有些瀏覽器或 App 會改掉副檔名。請把檔名改回 `studio.printlab.alpha_PS.ccx`，不要解壓縮，再按兩下安裝。Windows 看不到副檔名時，請先在檔案總管開啟副檔名顯示。

**按兩下打不開：** 如果出現無法開啟這種檔案的訊息，請在檔案上按右鍵，把開啟方式改成 Unified Plugin Installer Agent。

## 備份、更新與移除

更新、換機或移除前，先儲存文件。在「收藏」頁逐一載入要保留的收藏或設定槽，按「匯出目前風格」，每款另存一個 JSON。風格檔只含設定，請另外備份圖片和 PSD。

更新時依新版發布說明操作。若要移除，請在 Photoshop 選「增效模組 → 管理增效模組」，按 PRINT LAB 旁的三點圖示，再選「解除安裝」。重新安裝後，可用「匯入風格檔」載入 JSON，再按「收藏」保存。

[回報問題](https://github.com/ogoo2997/PRINT-LAB-Releases/issues) 時請附上系統、Photoshop 與外掛版本、操作步驟和錯誤訊息。回報內容公開，請先遮住截圖中的私人資料。

---

## English

**[Download PRINT LAB v0.6.188 Alpha 1 (.ccx, 12.8 MB)](https://github.com/ogoo2997/PRINT-LAB-Releases/releases/download/v0.6.188-alpha1/studio.printlab.alpha_PS.ccx)**

**This build has not yet been tested in Photoshop. Try it on a copy of your document first.** Export your favorites and presets before updating. You can [browse the gallery](https://ogoo2997.github.io/PRINT-LAB-Releases/gallery.html?lang=en#gallery) without installing the plugin.

### Prepare your document

- You’ll need Photoshop desktop 25.0 or later and the Creative Cloud desktop app.
- Save a copy of your PSD. Use RGB, 8 bits per channel, and a canvas of up to 24 million pixels, such as 6,000 × 4,000. Documents with artboards are currently unsupported.

### Install and make a first print

1. Double-click `studio.printlab.alpha_PS.ccx`. When Creative Cloud shows a warning, [check the source](#if-you-see-a-warning-during-installation), then click **Install**. Restart Photoshop and choose **Plugins → PRINT LAB**.
2. Select a pixel, text or shape layer, a Smart Object or a group, then click **Read Layer**. Select several layers to print them together. If reading fails, make a merged copy and read that copy instead.
3. Choose **Comic Pop**, then go to **Adjust → Paper**, click the swatch and try **Newsprint**. Once the preview updates, click **Quick Apply**. Toggle the new layer’s visibility to compare it with the original, or use Photoshop’s **Undo** to remove the last print.

Click **Read Layer** again after editing the source or switching layers. The language button beside it lets you choose Traditional Chinese, English, Japanese or Korean.

### If you see a warning during installation

Creative Cloud first warns you that the plugin is not from the Creative Cloud Marketplace. PRINT LAB is currently distributed on GitHub and has not been reviewed by Adobe, so this warning appears. The exact wording depends on your Creative Cloud version and language. Before you click **Install**, check that:

- You downloaded the file from the [official PRINT LAB download page](https://github.com/ogoo2997/PRINT-LAB-Releases/releases). If someone else passed it on, compare its SHA-256 first. A modified version will not match, so install one only if you trust the person who made it.
- The file is named `studio.printlab.alpha_PS.ccx`.
- To confirm that the file has not been altered, compare its SHA-256 with the value at the bottom of this page. On Windows, run `Get-FileHash .\studio.printlab.alpha_PS.ccx` in PowerShell. On a Mac, run `shasum -a 256 studio.printlab.alpha_PS.ccx` in Terminal.

If you are not sure where the file came from, do not install it. Download it again from the official page.

**The download is renamed to .bin:** Some browsers and apps change the extension. Rename the file back to `studio.printlab.alpha_PS.ccx` without unzipping it, then double-click it. If Windows hides the extension, turn on file name extensions in File Explorer first.

**Double-clicking does not work:** If you see a message that this type of file cannot be opened, right-click the file and choose to open it with Unified Plugin Installer Agent.

### Back up, update or uninstall

Before updating, switching computers or uninstalling, save your documents. On the **Saved** page, load each saved look or slot you want to keep and click **Export**. Save each as a separate JSON file. Style files contain settings only, so back up your images and PSDs separately.

For updates, follow the new release notes. To remove PRINT LAB, choose **Plugins → Manage Plugins** in Photoshop, click the three dots next to it and choose **Uninstall**. After reinstalling, use **Import** to load each JSON file and **Save** to keep the look.

When [reporting an issue](https://github.com/ogoo2997/PRINT-LAB-Releases/issues), include your operating system, Photoshop and plugin versions, steps to reproduce the issue and the error message. Reports are public. Hide private details in screenshots before posting.

---

## 日本語

**[PRINT LAB v0.6.188 Alpha 1 をダウンロード（.ccx、12.8 MB）](https://github.com/ogoo2997/PRINT-LAB-Releases/releases/download/v0.6.188-alpha1/studio.printlab.alpha_PS.ccx)**

**このバージョンは Photoshop での動作をまだ確認していません。まずはドキュメントのコピーでお試しください。** 旧バージョンから更新する場合は、保存済みのスタイルとスロットの設定を先に書き出してください。[作例ギャラリー](https://ogoo2997.github.io/PRINT-LAB-Releases/gallery.html?lang=ja#gallery)はプラグインをインストールしなくてもご覧いただけます。

### ドキュメントの準備

- デスクトップ版 Photoshop 25.0 以降と Creative Cloud デスクトップアプリが必要です。
- まず PSD ファイルのコピーを保存します。カラーモードは RGB、ビット数は 8 ビット／チャンネルに設定してください。カンバスの上限は 2,400 万画素（例：6,000 × 4,000 ピクセル）です。アートボードを含むドキュメントにはまだ対応していません。

### インストールして印刷効果を試す

1. ダウンロードした `studio.printlab.alpha_PS.ccx` をダブルクリックし、Creative Cloud の警告が表示されたら[入手元を確認](#インストール時に警告が表示されたら)し、「インストール」をクリックします。Photoshop を再起動し、「プラグイン」→「PRINT LAB」を選びます。
2. ピクセルレイヤー、テキストレイヤー、シェイプレイヤー、スマートオブジェクト、グループのいずれかを選択し、「レイヤー読込」をクリックします。複数のレイヤーを選ぶと、まとめて効果をかけられます。読み込めない場合は、コピーを作成して 1 枚に統合し、そのレイヤーを読み込んでください。
3. 「コミック網点」を選び、「調整」→「用紙」の色見本をクリックして「新聞用紙」を選びます。プレビューが更新されたら「クイック適用」をクリックします。新しいレイヤーの目のアイコンをクリックすると、元の画像と見比べられます。適用を取り消すには、Photoshop の「取り消し」を使います。

元のレイヤーを編集したり、別のレイヤーを選んだりしたときは、もう一度「レイヤー読込」をクリックしてください。隣の言語ボタンで繁體中文、English、日本語、한국어を切り替えられます。

### インストール時に警告が表示されたら

Creative Cloud は最初に、このプラグインが Creative Cloud Marketplace のものではないことを警告します。PRINT LAB は現在 GitHub で配布しており、Adobe の審査を受けていないため、この警告が表示されます。実際の文言は Creative Cloud のバージョンや言語によって異なります。「インストール」をクリックする前に、次の点を確認してください。

- [PRINT LAB 公式ダウンロードページ](https://github.com/ogoo2997/PRINT-LAB-Releases/releases)からダウンロードしたファイルであること。他の人から受け取ったファイルは、先に SHA-256 を確認してください。改変版は値が一致しません。信頼できる人が提供したものだけをインストールしてください。
- ファイル名が `studio.printlab.alpha_PS.ccx` であること。
- ファイルが改変されていないことを確かめるには、SHA-256 をこのページの一番下の値と比べます。Windows では PowerShell で `Get-FileHash .\studio.printlab.alpha_PS.ccx`、Mac ではターミナルで `shasum -a 256 studio.printlab.alpha_PS.ccx` を実行します。

ファイルの入手元がはっきりしない場合はインストールせず、公式ページからダウンロードし直してください。

**ファイルが .bin になった場合：** ブラウザーやアプリによっては、拡張子が変わることがあります。解凍せずにファイル名を `studio.printlab.alpha_PS.ccx` に戻し、ダブルクリックしてください。Windows で拡張子が見えない場合は、先にエクスプローラーで拡張子を表示する設定にしてください。

**ダブルクリックしても開けない場合：** この種類のファイルを開けないというメッセージが出たら、ファイルを右クリックし、開くアプリとして Unified Plugin Installer Agent を選んでください。

### バックアップ、更新、アンインストール

更新、別のパソコンへの移行、アンインストールの前に、作業中のドキュメントを保存してください。「保存済み」や「スロット」から残したい設定を 1 つずつ読み込み、「書き出し」でそれぞれ別の JSON ファイルに保存します。スタイルファイルに含まれるのは設定だけです。画像と PSD ファイルは別途バックアップしてください。

更新の手順は新しいバージョンのリリースノートをご覧ください。削除する場合は、Photoshop で「プラグイン」→「プラグインを管理」を選び、PRINT LAB の横の 3 つの点をクリックしてアンインストールします。再インストール後は「読み込み」で JSON ファイルを開き、「☆ 保存」でスタイルを保存できます。

[不具合を報告する](https://github.com/ogoo2997/PRINT-LAB-Releases/issues)際は、OS、Photoshop、プラグインの各バージョン、再現手順、エラーメッセージをお知らせください。報告は公開されます。スクリーンショットに個人情報が写っている場合は、投稿前に隠してください。

---

## 한국어

**[PRINT LAB v0.6.188 Alpha 1 다운로드(.ccx, 12.8 MB)](https://github.com/ogoo2997/PRINT-LAB-Releases/releases/download/v0.6.188-alpha1/studio.printlab.alpha_PS.ccx)**

**이 버전은 아직 Photoshop에서 테스트하지 않았습니다. 먼저 문서 사본으로 사용해 보세요.** 이전 버전에서 업데이트하려면 먼저 보관함에 저장한 스타일과 슬롯에 저장한 설정을 내보내세요. 플러그인을 설치하지 않아도 [갤러리](https://ogoo2997.github.io/PRINT-LAB-Releases/gallery.html?lang=ko#gallery)에서 인쇄 효과를 비교할 수 있습니다.

### 문서 준비하기

- 데스크톱용 Photoshop 25.0 이상과 Creative Cloud 데스크톱 앱이 필요합니다.
- 먼저 PSD 파일의 사본을 저장하세요. 색상 모드는 RGB로, 비트 심도는 채널당 8비트로 설정하세요. 캔버스는 최대 2,400만 픽셀(예시 6,000 × 4,000픽셀)까지 지원합니다. 아트보드가 있는 문서는 아직 지원하지 않습니다.

### 설치하고 인쇄 효과 적용하기

1. 다운로드한 `studio.printlab.alpha_PS.ccx` 파일을 두 번 클릭하고 Creative Cloud의 경고가 표시되면 [출처를 확인](#설치할-때-경고가-표시되면)한 다음 **설치**를 클릭하세요. Photoshop을 다시 시작한 다음 **플러그인 → PRINT LAB**을 선택하세요.
2. 픽셀 레이어, 문자 레이어, 모양 레이어, 고급 개체, 그룹 중 하나를 선택하고 **레이어 읽기**를 클릭하세요. 여러 레이어를 함께 선택하면 한꺼번에 효과를 적용할 수 있습니다. 읽지 못하면 레이어를 복제해 하나로 병합한 다음 그 레이어를 읽으세요.
3. **만화 망점**을 선택한 다음 **조정 → 용지**에서 색상 견본을 클릭하고 **신문 용지**를 선택하세요. 미리 보기가 업데이트되면 **빠른 적용**을 클릭하세요. 새 레이어의 눈 아이콘을 클릭하면 원본과 비교할 수 있습니다. 적용한 효과를 취소하려면 Photoshop의 **실행 취소**를 사용하세요.

원본을 수정하거나 다른 레이어를 선택한 뒤에는 **레이어 읽기**를 다시 클릭하세요. 바로 옆의 언어 버튼으로 繁體中文, English, 日本語, 한국어 중 원하는 언어를 선택할 수 있습니다.

### 설치할 때 경고가 표시되면

Creative Cloud는 먼저 이 플러그인이 Creative Cloud Marketplace에서 받은 것이 아니라고 경고합니다. PRINT LAB은 현재 GitHub에서 배포하며 Adobe의 심사를 받지 않았기 때문에 이 경고가 표시됩니다. 실제 문구는 Creative Cloud 버전과 언어에 따라 다릅니다. **설치**를 클릭하기 전에 다음을 확인하세요.

- [PRINT LAB 공식 다운로드 페이지](https://github.com/ogoo2997/PRINT-LAB-Releases/releases)에서 다운로드한 파일인지 확인하세요. 다른 사람이 전달한 파일은 먼저 SHA-256을 확인하세요. 수정한 버전은 값이 일치하지 않으므로, 믿을 수 있는 사람이 제공한 버전만 설치하세요.
- 파일 이름이 `studio.printlab.alpha_PS.ccx`인지 확인하세요.
- 파일이 변경되지 않았는지 확인하려면 SHA-256을 이 페이지 맨 아래의 값과 비교하세요. Windows에서는 PowerShell에 `Get-FileHash .\studio.printlab.alpha_PS.ccx`를, Mac에서는 터미널에 `shasum -a 256 studio.printlab.alpha_PS.ccx`를 입력하세요.

파일의 출처를 잘 모르겠다면 설치하지 말고 공식 페이지에서 다시 다운로드하세요.

**다운로드한 파일이 .bin으로 바뀐 경우:** 일부 브라우저나 앱은 확장자를 바꿉니다. 압축을 풀지 말고 파일 이름을 `studio.printlab.alpha_PS.ccx`로 되돌린 다음 두 번 클릭하세요. Windows에서 확장자가 보이지 않으면 먼저 파일 탐색기에서 파일 확장명 표시를 켜세요.

**두 번 클릭해도 열리지 않는 경우:** 이 유형의 파일을 열 수 없다는 메시지가 나타나면 파일을 마우스 오른쪽 버튼으로 클릭하고 연결 프로그램으로 Unified Plugin Installer Agent를 선택하세요.

### 백업, 업데이트 및 제거

플러그인을 업데이트하거나 제거하기 전, 또는 다른 컴퓨터로 옮기기 전에 작업 중인 문서를 저장하세요. 보관함이나 슬롯에서 유지할 설정을 하나씩 불러온 다음 **내보내기**를 클릭해 각각 별도의 JSON 파일로 저장하세요. 스타일 파일에는 설정만 포함되므로 이미지와 PSD 파일은 따로 백업하세요.

업데이트 방법은 새 버전의 릴리스 노트를 참고하세요. 플러그인을 제거하려면 Photoshop에서 **플러그인 → 플러그인 관리**를 선택하고 PRINT LAB 옆의 점 3개 아이콘을 클릭한 다음 **제거**를 선택하세요. 다시 설치한 후에는 **가져오기**로 JSON 파일을 불러온 다음 **☆ 저장**을 클릭해 스타일을 보관할 수 있습니다.

[문제를 신고할 때](https://github.com/ogoo2997/PRINT-LAB-Releases/issues)는 운영 체제, Photoshop, 플러그인의 버전과 문제를 재현하는 방법, 오류 메시지를 알려 주세요. 신고 내용은 공개되므로 스크린샷에 개인 정보가 있다면 가린 뒤 올려 주세요.

---

[v0.6.188 Alpha 1 · 版本資訊 / Release notes](https://github.com/ogoo2997/PRINT-LAB-Releases/releases/tag/v0.6.188-alpha1) · 12,842,480 bytes

SHA-256 · `c0f5ddb25857d4d1ec9f08162cdabcb297e6cbe5a874afab09a13aaf8018c5cf`
