/**
 * 本文画像の実寸を読む (ビルド時専用)。
 *
 * 読み込み前の img は実寸が分からず 0×0 で描かれるため、LQIP の背景が見えない。
 * 実寸を CSS 変数 (--img-w / --img-h) として img に渡し、CSS 側で読み込み前から
 * 縦横比どおりの枠を作る。width / height 属性にしないのは、属性の有無で
 * 「幅を明示した画像」を判定している既存の CSS・スクリプトと区別するため。
 *
 * プリプロセッサ (同期) からも呼ぶため、同期で読める image-size を使う。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { imageSize } from 'image-size';

export interface ImageSize {
  width: number;
  height: number;
}

/** 同じ画像を何度も読まないためのメモ (記事をまたいで共有する) */
const sizeCache = new Map<string, ImageSize | undefined>();

/** EXIF の向きが 5〜8 の画像は 90° 回転して表示されるため、縦横が入れ替わる */
const ROTATED_ORIENTATION_MIN = 5;

/** `/img/a.webp` のようなサイト内の絶対パスを public/ 配下のファイルパスにする */
function publicFilePath(src: string): string | undefined {
  if (!src.startsWith('/') || src.startsWith('//')) return undefined;
  const pathname = src.split(/[?#]/)[0];
  try {
    return path.join(process.cwd(), 'public', decodeURIComponent(pathname));
  } catch {
    return undefined; // 不正なパーセントエンコーディング
  }
}

function readImageSize(filePath: string): ImageSize | undefined {
  try {
    const { width, height, orientation } = imageSize(readFileSync(filePath));
    if (!(width > 0 && height > 0)) return undefined;
    const rotated = (orientation ?? 0) >= ROTATED_ORIENTATION_MIN;
    return rotated ? { width: height, height: width } : { width, height };
  } catch {
    return undefined; // ファイルが無い・形式を判別できない画像は寸法なしで描く
  }
}

/** サイト内の画像の実寸を返す。外部 URL や読めない画像は undefined */
export function getLocalImageSize(src: string): ImageSize | undefined {
  const filePath = publicFilePath(src);
  if (!filePath) return undefined;
  if (!sizeCache.has(filePath)) sizeCache.set(filePath, readImageSize(filePath));
  return sizeCache.get(filePath);
}

/** 実寸を CSS 変数の宣言にする (style 属性に足す) */
export function imageSizeStyle(size: ImageSize): string {
  return `--img-w:${size.width};--img-h:${size.height}`;
}
