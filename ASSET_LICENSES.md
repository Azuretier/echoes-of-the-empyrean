# 素材の出典と利用条件

GPT-6.3 Astra を使って制作したゲームの公開用プロトタイプです。ここでは、公開版に含めた素材と第三者の利用条件をまとめています。

## 本作品用に制作した素材

| 内容 | 収録先と作り方 |
| --- | --- |
| リュシアの顔、耳、まつ毛、瞳 | `src/hero/anatomy.ts`、`features.ts`、`head.ts`、`portraitMaterials.ts`、`skinResponse.ts`。頭部を横断面と局所的な起伏から構築し、眼とまぶた、耳、飾りを立体形状にした。表情・顔型の形状差分と陰影を実行時に計算 |
| 顔の色、空の基礎画像 | `src/hero/lucia.png` と `src/sky.png`。この制作時に OpenAI の画像生成機能で生成したオリジナル画像。前者から立体形状の肌、眉、唇の色を取り、後者は空のパノラマと環境光に使用。目、髪、衣装と顔の輪郭は形状を持つ |
| 髪型と装飾 | `src/hero/locks/` と `hair.ts`。頭部と肩の動きに応じた毛束、細い繊維とハイライトの分布を生成 |
| 身体、衣装、翼、装備 | `src/hero/bodyMesh.bin` は本作のスキニング対応モデル。型紙、曲面、刺繍、リグ、バインド姿勢、近遠の索引、事前の遮蔽計算は `bodyPattern.ts`、`bodyRig.ts`、`bodyLoom.ts`、`bodyBake.ts`、`bodyPack.ts` と部品別のファイル。実行時に `bodyMesh.ts` が展開。動作は `motion.ts`、`motionPoses.ts` などで合成 |
| 交換用の人物モデル | `Lucia.glb` は本作の初期外見の立体形状とアニメーションから生成。Three.js の GLTFExporter を使用。肌・眼・毛束の材質は `tools/model-portrait.mjs` と `tools/model.mjs` で変換。独立して入手した第三者の人物素材は使用していない |
| 守護者・鐘守と演出 | `src/fx/`。部位の形、関節、動き、結界、衝撃波、魔法陣、発光と攻撃予兆を専用コードで生成 |
| 空中都市と雲海 | `src/world/` と `src/render/`。島と建築、植栽、水、滝、空を泳ぐ生物、天候の動き、環境光、画面処理。石、岩、樹皮、花や幟の画像は `src/world/tile/generate.py` と `herbarium.py` から生成。照明用の `src/art/sky.pmrem` は `tools/reflections.py` と Three.js の PMREMGenerator で作成 |
| ロゴ、文字と図案 | 翼と欠けた環を組み込んだ `src/art/emblem.svg` は文字の輪郭を下記の明朝体から取得し、金工細工と組み合わせた。星図、アイコン、画面装飾は `src/ui/` の SVG と CSS |
| 効果音・環境音 | `src/audio/` の Web Audio 処理と音源庫。元の117区間のうち39区間が本作用の合成音、78区間が下記の単音録音。公開版は足音や風などの効果音・環境音だけを使用。楽曲・演奏データは含まない |
| 画面写真 | ゲームを Chromium の WebGL 2 で描画したもの |

本作向けのコードと生成物に、ここで一律の第三者ライセンスを新設していません。生成画像の扱いについては適用される OpenAI の利用条件もご確認ください。

## 利用した第三者の素材とライブラリ

| 収録物 | 出典 | 条件と同梱先 |
| --- | --- | --- |
| three 0.180.0 | [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) | MIT　`licenses/three-MIT.txt` |
| fflate の展開処理 | [Three.js 内の fflate](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/libs/fflate.module.js)　Arjun Barrett | MIT　`src/hero/bodyFFLATE-LICENSE.txt` |
| 日本語書体 | [Zen Old Mincho](https://github.com/google/fonts/tree/main/ofl/zenoldmincho)　The Zen Old Mincho Project Authors | SIL Open Font License 1.1　`licenses/zenoldmincho-OFL.txt` |
| 欧文書体 | [Cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel)　The Cinzel Project Authors | SIL Open Font License 1.1　`licenses/cinzel-OFL.txt` |
| 管弦楽単音59点 | [VS Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)　Sam Gossner、Simon Dalzell、Elan Hickler / Soundemote | CC0 1.0　`src/audio/CC0-1.0.txt` |
| ピアノ・打楽器単音19点 | [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e)　Versilian Studios LLC | CC0 1.0　`src/audio/VCSL-CC0-1.0.txt` |

文字は使用範囲を絞り、内部名を Kaname Empyrean と Orbis Empyrean に変更して WOFF2 で同梱しました。加工後の書体にも OFL が適用されます。各音のリポジトリ、リビジョン、元のファイル名、Git オブジェクト ID は `src/audio/library.json` で確認できます。公開版の効果音と音源の詳細は `src/audio/README.md` にあります。

配信フォルダの `NOTICE.txt` に権利表示と条件の原文をまとめ、単体 HTML にも `third-party-licenses` として埋め込みました。配布時にもこれらを保持してください。ビルドと試験に使った Node.js、TypeScript、Vite、Python、Playwright、FFmpeg、各ブラウザ本体はゲームの配布ファイルには含めていません。開発依存関係は `package-lock.json` に固定しています。

## 編集用素材を再生成する場合

通常は生成されたバイナリをそのまま使用します。モデルとテクスチャを変更するときに限り、ソースのルートで以下を実行できます。

- 交換用モデルは開発サーバーで `/tools/model.html` を開き、「GLB を作成」ボタンで生成します。
- 身体と衣装の型紙を変更したあとに `npx tsx src/hero/bodyBake.ts`。
- 植物・岩などは Python 3、NumPy、SciPy、Pillow で `python3 src/world/tile/generate.py` と `python3 src/world/tile/herbarium.py`。
- フォントと題字は Python 3、fontTools、Brotli で `python3 tools/typography.py`。初回は Google Fonts から上記の元ファイルを取得します。
- 空の反射用データは開発サーバーを起動してから Python 3、Playwright、Chromium で `python3 tools/reflections.py`。
