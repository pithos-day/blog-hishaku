---
title: フレンドリンク・メディア・リンク埋め込み
date: 2026-10-04 13:00:00
description: Hexoタグ風構文のフレンドリンク、動画・音声ブロック、画像比較スライダー、独行URLのOGPカード埋め込みを紹介する記事です。
tags:
  - サンプル
  - 構文
categories:
  - ツール
keywords:
  - links
  - media
  - OGP
  - フレンドリンク
---

blog-hishaku には、Hexo のタグプラグインに似た構文が用意されています。また、段落に URL だけを書くと OGP プレビューカードに変換されます。

## フレンドリンク `{% links %}`

`{% links %}` と `{% endlinks %}` の間に YAML 形式でサイト情報を書くと、カードグリッドとして表示されます。

{% links %}
- site: Astro
  url: https://astro.build/
  owner: Astro Team
  desc: モダンなWebフレームワーク
  color: '#ff5d01'
- site: MDN Web Docs
  url: https://developer.mozilla.org/
  owner: Mozilla
  desc: Web技術の包括的なリファレンス
- site: example
  url: https://example.com/
  desc: 画像とカラーを省略した簡易カード
{% endlinks %}

### フィールド

| フィールド | 必須 | 説明 |
| --- | --- | --- |
| `site` | あり | カードの表示名 |
| `url` | あり | リンク先URL |
| `owner` | - | 管理者名 |
| `desc` | - | サイトの説明 |
| `image` | - | アバター画像のパス |
| `color` | - | カードのアクセント色 (hex / named / rgb / hsl) |

## メディアブロック `{% media %}`

### 動画

{% media video %}
- name: サンプル動画
  url: https://example.com/sample.mp4
{% endmedia %}

### 音声

音声は再生プレイヤーではなく、楽曲へのリンクカードとして表示されます。

{% media audio %}
- name: サンプルソング
  url: https://example.com/song
- title: PLAYLIST
  list:
    - https://example.com/track/1
    - https://example.com/track/2
{% endmedia %}

## 画像比較 `{% compare %}`

同じサイズの画像 2 枚を重ね、中央のバーを左右に動かして比べられます。左側に `before`、右側に `after` の画像が出ます。バーはドラッグのほか、画像のクリックやキーボードの矢印キーでも動かせます。右クリックのメニューは、その位置に見えている方の画像のものが出ます。画像にカーソルを乗せると右上に出るズームボタンで、比較できる状態のまま拡大表示できます。

{% compare %}
before: /img/plum-mono.webp
after: /img/plum.webp
beforeLabel: モノクロ
afterLabel: カラー
caption: 梅 — モノクロとカラーの比較
{% endcompare %}

`position` を指定すると、バーの初期位置を変えられます。`right` にすると、最初は `before` の画像だけが見えます。

{% compare %}
before: /img/plum-mono.webp
after: /img/plum.webp
position: right
{% endcompare %}

| フィールド | 必須 | 説明 |
| --- | --- | --- |
| `before` | あり | 左側に出す画像のパス |
| `after` | あり | 右側に出す画像のパス (`before` と同じサイズにする) |
| `beforeLabel` | - | 左上に出すラベル (画像の代替テキストにも使う) |
| `afterLabel` | - | 右上に出すラベル (画像の代替テキストにも使う) |
| `caption` | - | 画像の下に出すキャプション |
| `position` | - | バーの初期位置。`left` / `center` / `right` か 0〜100 の数値 (既定は `center`) |

## リンク埋め込み

段落に URL そのものだけを書くと、ビルド時に OGP 情報を取得してプレビューカードに変換されます。

https://developer.mozilla.org/

取得に失敗した場合は素のリンクとして残るため、リンク切れでもビルドは止まりません。取得結果は `.cache/og-data.json` にキャッシュされます。

X(Twitter)のステータスURLを書く場合は、静的ツイートカードに変換されます。

## テストチェックリスト

1. フレンドリンクがカードグリッドで3件表示される
2. 動画ブロックに `<video>` プレイヤーが表示される
3. 音声ブロックに楽曲リンクが表示される
4. 独行URLがOGPカードに変換される
