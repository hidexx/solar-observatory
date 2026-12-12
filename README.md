# SOLAR OBSERVATORY

**[ブラウザで太陽を観察する](https://hidexx.github.io/solar-observatory/)**

太陽表面の粒状斑から内部の核まで、視点を動かして探索できる教育用3Dシミュレーターです。Three.js、TypeScript、GLSL を使い、ブラウザ上で描画します。日本語と英語に対応しています。

WebGL 2 が有効なブラウザで開いてください。ライブ観測データは使用しておらず、磁気流体力学の計算や太陽活動の予測は行いません。

## 最初の観察

1. 可視光で黒点を拡大し、周囲の粒状斑を観察します。
2. 紫外線と極端紫外線に切り替え、明るい領域やループの違いを比較します。
3. 「フレア発生」を押すと、表面の増光とプラズマの噴出を観察できます。
4. 内部断面では矢印で核からコロナまでの6層を選択できます。

| 操作 | 方法 |
| --- | --- |
| 視点を回転 | ドラッグ |
| 拡大・縮小 | ホイール、ピンチ、または画面の＋／－ |
| 時間の操作 | 下部で一時停止・再生、0.5～10倍速を選択 |
| 太陽活動の調整 | 右の設定パネル。スマートフォンでは右下から開閉 |
| 言語・画質 | 画面右上で切り替え |

## Intel HD Graphics 630 向けの設定

右上の画質を低・中・高から選択します。初期値は中です。全設定で30fpsを目標とし、バックグラウンドでは描画を休止します。自動調整はGPU使用率を直接取得せず、実際の描画間隔から負荷を推定します。約1.2秒ごとの測定で27fps未満が2回続くと縦横の解像度と粒子数を減らし、29fpsを超える状態が6回続くと段階的に戻します。縦横の解像度の下限は各設定の55%です。

| 画質 | 内部画素数の目安上限 | プロミネンス粒子の上限 | 噴出粒子の上限 | Bloomの縦横サイズ |
| --- | ---: | ---: | ---: | ---: |
| 低 | 86万 | 8,000 | 2,000 | 1/6 |
| 中 | 185万 | 17,500 | 4,500 | 1/5 |
| 高 | 285万 | 29,000 | 7,500 | 1/4 |

フルHDでの確認はビルドと単体HTML生成後に node bench.mjs solar.html optimized を実行します。ChromeのWebGLレンダラー名、内部解像度、約5秒間の描画回数、経過ミリ秒、表示fps、画面サイズをJSONに記録し、各画質と拡大時、フレアのスクリーンショットを保存します。表示fpsはアプリが描画した回数であり、モニターへの表示完了を測る値ではありません。

画面に見える粒状斑は起動時に生成したセル状テクスチャと3Dノイズの合成です。[NASA/SDOのフレア映像](https://science.nasa.gov/svs/february-16-2024-x25-solar-flare/)を参考に、ループ状の発光、表面の増光、広がる噴出物を組み合わせました。

## 開発と公開

Node.js 22.12 以降の 22 系を使用します。

```sh
git clone https://github.com/hidexx/solar-observatory.git
cd solar-observatory
npm ci
npm run dev
```

npm run build で型検査後に dist を生成し、npm run preview で確認できます。
node standalone.mjs でオフライン用の solar.html も生成できます。
Chrome での確認には開発サーバーを起動して node test.mjs を実行します。Windows 以外では CHROME_PATH に実行ファイルを設定してください。撮影画像は実行時の作業フォルダに保存されます。

GitHub Pages の公開元は GitHub Actions です。PR ではビルドだけを確認し、main へのプッシュまたは main での [手動実行](https://github.com/hidexx/solar-observatory/actions/workflows/pages.yml) で dist を公開します。Dependabot の更新はビルド、描画、ライセンスを確認してから取り込みます。

本番ビルド時に publish.mjs が Content Security Policy とインライン CSS のハッシュを生成します。単体版では埋め込まれた JS と CSS のハッシュを再計算します。開発サーバーのホットリロードには本番ポリシーを適用しません。

## ライセンスとクレジット

配信する Three.js と Vite の modulepreload 互換処理の [著作権表示と MIT ライセンス全文](https://hidexx.github.io/solar-observatory/THIRD_PARTY_NOTICES.txt) は、インストールしたパッケージからビルド時に生成します。単体 HTML にも同梱しています。

[Three.js](https://threejs.org/) は MIT ライセンスで提供されています。[著作権表示とライセンス全文](public/three-LICENSE.txt) を公開サイトにも同梱しています。NASA の観測資料は表現の参考にしており、画像・動画・ロゴは配布物に含まれません。本プロジェクトは NASA の公式製品ではありません。独自コードには別途オープンソースライセンスを設定していません。

## 観測資料と表現

- [NASA Sun Facts](https://science.nasa.gov/sun/facts/) — 直径約140万 km、光球約5,500°C、赤道約25日、極約36日。自転の角速度は緯度の正弦の二乗で補間し、赤道の1周を約180秒に短縮しています。
- [NASA MSFC Solar Interior](https://solarscience.msfc.nasa.gov/interior.shtml) — 中心約1,500万°C、核と放射層の境界は半径の約25%、放射層と対流層の境界は約70%。境界の遷移領域を省略し、光球・彩層を拡大しています。
- [NASA SDO Channels](https://sdo.gsfc.nasa.gov/data/channels.php) — HMI、AIA 1700 Å、171 Å の観測対象を参考にした疑似色。放射輸送やスペクトルの計算は行いません。

粒状斑、黒点、フレアと同時に発生するコロナ質量放出は視覚表現です。大域的な磁力線は双極子を用いた模式図で、局所的なアーチや白黒の極性表示とは独立しています。
