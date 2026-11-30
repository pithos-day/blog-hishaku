/**
 * LQIP のキャッシュキー変換のテスト。
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { imagePathToKey } from '../src/lib/lqip.ts';

test('imagePathToKey: /img/ を外して public/img/ からの相対パスにする', () => {
  assert.equal(imagePathToKey('/img/plum.webp'), 'plum.webp');
  assert.equal(imagePathToKey('/img/covers/a.webp'), 'covers/a.webp');
});

test('imagePathToKey: パーセントエンコードされたパスをデコードする', () => {
  assert.equal(imagePathToKey('/img/%E6%A2%85%20a.webp'), '梅 a.webp');
});

test('imagePathToKey: 未エンコードのパスはそのまま使う', () => {
  assert.equal(imagePathToKey('/img/梅.webp'), '梅.webp');
  // デコードできない `%` を含む場合も落とさない
  assert.equal(imagePathToKey('/img/100%.webp'), '100%.webp');
});

test('imagePathToKey: クエリとフラグメントを外す', () => {
  assert.equal(imagePathToKey('/img/plum.webp?v=2#top'), 'plum.webp');
});
