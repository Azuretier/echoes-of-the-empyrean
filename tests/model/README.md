# 交換用モデルの出力と確認

本編は `src/hero/` から直接リュシアを作り、人物画面とフィールドで使い回します。ゲーム実行時に GLB を読み込む必要はありません。

## 書き出し

1. ソースのルートで `npm ci`、`npm run dev` を実行します。
2. ブラウザで `http://127.0.0.1:5173/tools/model.html` を開き、「GLB を作成」を押します。肌と虹彩を描くため WebGL 2 を使用します。
3. ファイルを保存します。標準の glTF 2.0 ビューワー、Blender などで開けます。白っぽい照明と青みの弱い環境光を使うと、銀髪と金の反射を分けて見られます。

本作の初期外見で出力した `Lucia.glb` は約37 MiB、34メッシュ、59関節、441,598三角形です。ファイル内に材質、画像、形状差分、アニメーションを含めました。主な制御点は `hips`、`sternum`、`head`、`palm_R`、`foot_L`、`wingFan_L` など。単位はメートルです。

| クリップ | 動き |
| --- | --- |
| Atelier | 鑑賞用の立ち姿、呼吸、瞬き |
| Walk、Run | 歩行、走り。足運びに合わせてルートは別途移動させる前提 |
| Flight | 前進姿勢と羽ばたき |
| Wings | 鑑賞用の開翼姿勢 |
| Oath | 胸に手を当てて微笑む姿勢 |

瞬きの `blink`、顎の `jaw`、目の大きさの `eyes`、鼻筋の `nose`、閉眼時の補正 `blinkEyes` を、顔と目、まつ毛で同じ値にそろえます。笑みの `relief` は顔にのみあります。

**目の大きさを変更する場合**　ゲームでは `blinkEyes = blink × eyes` を毎フレーム再計算しています。GLB の初期状態と収録した6本の動作は `eyes = 0` です。外部ツールで目を大きくしたり小さくしたりしたときは、三つのメッシュで `blinkEyes` を同じ積に設定してください。Blender で負の値が必要なときはシェイプキーの範囲を −1 まで広げます。

各動作の開始と終端を同じ姿勢に合わせています。Blender ではリグ、顔、目、まつ毛、耳飾りなどにアクションが分かれて読み込まれます。動きを選ぶときに同名の NLA トラックをそろえると全体が連動します。

## 本編との違い

色、鎧の凹凸、布目、刺繍や金具、素肌の反射の大きさを glTF の PBR として出力しました。頭部には後頭部のつなぎ目で分けた新しい UV を用意し、本編の肌の計算を 2048×2048 の色・粗さに変換しています。虹彩は 2048×512 の両眼用テクスチャです。毛束の奥と手前に別の透過材質を使います。顔と肩に追従するよう、髪に二つのジョイントの重みを持たせました。

本編で毎フレーム計算する虹彩の視差、瞳孔径、目線、肌の光の回り込み、方向別の髪の反射、青い髪飾りの内部反射、慣性、風の動き、魔法演出は、他の制作ツールでそのまま再現されません。シェーダー固有の反射や動作を評価するにはゲームの人物画面を使ってください。交換用には全動作から鑑賞と移動の6本を選んで収録し、全身の動作合成やコンボは `src/hero/motion.ts` と `motionPoses.ts` に収録しています。

画像の圧縮が終わる順序によって、GLB 内に格納される9枚の PNG の順番が異なることがあります。再出力の比較には `python3 tests/model/compare.py ../Lucia.glb verify-model/Lucia.glb` を使えます。同じ書き出し処理で作った2ファイルについて、各画像を対応する参照先で照合し、残るバッファと glTF の内容も比較します。別のツールで再圧縮したモデルの見た目を比較する機能はありません。

## 検証

`validation.json` は glTF Validator、`blender.json` は Blender、`reimport.json` は Three.js 単独で読み込んだ検査結果です。`reimport.json` の points は動作ごとの左足首の最低・最高位置、左翼の先の関節の横方向の最大位置です。ループの数値比較は、各チャンネルの最初と最後の成分ごとの最大差を記録します。

手順例を示します。開発用サーバーを立ち上げたまま、ソースのルートから実行します。ブラウザ検査には Python の Playwright と Chromium、規格検査には追加の npm パッケージ、外部ツールによる読み込みには Blender が必要です。普段のゲーム実行やビルドにはいずれも不要です。

```sh
python3 tests/model/export.py verify-model
npm install --no-save --package-lock=false --ignore-scripts gltf-validator@2.0.0-dev.3.10
node tests/model/check.mjs verify-model
python3 tests/model/reimport.py verify-model
blender --background --factory-startup --threads 1 --python-exit-code 1 --python tests/model/blender-check.py -- verify-model
```

検証時は Linux x86_64、Blender 4.3.2 を使用。実機 GPU がない場合の再読み込み試験のみ、環境変数 `SOFTWARE=1` で Chromium の SwiftShader を選べます。

## 衣装、背景の画像と書体の照合

ビルド用のファイルを照合する場合は、ソースのルートで `sha256sum -c tests/model/production.sha256` を実行します。同じ環境で素材を作り直す手順は `ASSET_LICENSES.md` の「編集用素材を再生成する場合」を参照してください。再生成すると対象のファイルは上書きされます。原本と比較するには作業用のコピーを使ってください。

配布時には別フォルダにソースをコピーし、以下の条件で17ファイルを再生成しました。

- Node.js 24.22.3、`npm ci`。身体と衣装は `bodyBake.ts` の既定値、1176角・60方向。
- Python 3.12、NumPy 2.3.5、SciPy 1.17.0、Pillow 13.0.0、libwebp 1.6.0。地表・植生・布・水の12枚。
- fontTools 4.61.1、Brotli 1.2.1。フォント2点と題字1点。元の書体は Google Fonts から取得したキャッシュを利用。
- Chromium 156.0.8078.79、Three.js r180。元の空の画像から反射用データを生成。

再取得時の書体の更新、演算や圧縮ライブラリのバージョンの違いにより、同じように見えても出力のハッシュが変わることがあります。使用した元書体の SHA-256 は以下の通りです。

```txt
d98b9783652081f7f9e662b0568bddeaf6462962dd39edf68781268eb60ea3a0  ZenOldMincho-SemiBold.ttf
f4d83d34d1f6c741193e4acf4b3dff9531e5a67b6aa65228d00a7db72a4e0f34  Cinzel[wght].ttf
```
