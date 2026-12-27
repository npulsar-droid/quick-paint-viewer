# QuickPaintViewer

![QuickPaintViewer Overview](https://raw.githubusercontent.com/npulsar-droid/qiita-advent-media-2026/main/doctornet_quick_paint/ogp_doctornet_quick_paint_viewer_1200x630.png)

macOS 標準の「プレビュー.app」や Quick Look で日常的に感じる小さなストレスを解消するために作った、**超軽量・連続フォルダ閲覧 ＆ 1秒モザイク／四角隠しデスクトップアプリ** です（Electron 34 + React 19 + TypeScript + PDF.js）。

## 主な機能

- **`⌘ + Shift + Ctrl + 4` ➔ `⌘V` 直接貼り付け ＆ 即保存**：デスクトップをスクショファイルで散らかさず、クリップボードから直接貼り付けて 1 秒で個人情報マスキング（四角隠し・ピクセルモザイク・蛍光マーカー・ペン・テキスト）し、`⌘S` で Retina 自然解像度（`naturalWidth × naturalHeight`）のまま PNG 保存。
- **フォルダ丸ごとドロップ ＆ `←` / `→` 爆速連続めくり**：100 枚を超える画像（PNG / JPG / WebP / GIF / SVG / BMP）や PDF フォルダを一括スキャン＆自然順ソートして連続チェック。
- **ワンクリック `📁 Finderで表示` 連動**：Electron 32+ の `webUtils.getPathForFile()` ＋ フォルダ再帰パス復元により、閲覧中や保存直後のファイルを即座に Finder 上でハイライト表示。
- **ダーク UI でも破綻しない PDF 描画**：macOS の AppleDouble 隠しファイル（`._*.pdf`）自動除外・白背景保証・Worker 用 `Uint8Array` バッファコピー対応。

![DropZone UI](https://raw.githubusercontent.com/npulsar-droid/qiita-advent-media-2026/main/doctornet_quick_paint/01_quick_paint_dropzone_paste.png)

![Viewer & Masking Toolbar](https://raw.githubusercontent.com/npulsar-droid/qiita-advent-media-2026/main/doctornet_quick_paint/02_quick_paint_viewer_toolbar.png)

## Quick Start（macOS ネイティブ `.app` のビルド）

Node.js（v20 以上推奨）が入った Mac で以下のコマンドを実行すると、`~/Desktop/QuickPaintViewer.app` にスタンドアローン起動可能なネイティブアプリバンドル（Ad-hoc 署名済み）が生成されます。

```bash
git clone https://github.com/npulsar-droid/quick-paint-viewer.git
cd quick-paint-viewer
npm install

# 単体・結合テスト実行（Vitest 8 suites / 46 tests）
npm test

# ~/Desktop/QuickPaintViewer.app を生成（出力先は QUICK_PAINT_APP_PATH 環境変数で変更可能）
npm run build:app
```

開発モードでその場ですぐ起動したい場合は以下でも動作します：

```bash
npm run build && npm run app
```

## キーボードショートカット

| ショートカット | 動作 |
| :--- | :--- |
| `←` / `→` | フォルダ内の前／次の画像・PDF へ移動 |
| `⌘V` | クリップボードの画像（`⌘+Shift+Ctrl+4` スクショ等）を直接貼り付け |
| `⌘Z` / `⌘⇧Z` | 描画（四角隠し・モザイク・ペン等）の Undo / Redo |
| `⌘S` | Retina 自然解像度を維持して PNG 保存 |

## License

MIT License
