/**
 * rehypeImagePlaceholder の実寸付与のテスト。
 * public/img/plum.webp (640×960) を実寸の読み込み元に使う。
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { rehypeImagePlaceholder } from '../src/lib/markdown/rehype-image-placeholder.ts';

/** `<p>` (または `<a>`) に入った img を変換し、変換後の img を返す */
function transformImage(src, { href, style } = {}) {
  const img = {
    type: 'element',
    tagName: 'img',
    properties: { src, alt: '', style },
    children: [],
  };
  const parent = href
    ? { type: 'element', tagName: 'a', properties: { href }, children: [img] }
    : { type: 'element', tagName: 'p', properties: {}, children: [img] };
  rehypeImagePlaceholder()({ type: 'root', children: [parent] });
  return img;
}

test('rehypeImagePlaceholder: サイト内の画像に実寸の CSS 変数を付ける', () => {
  const img = transformImage('/img/plum.webp');
  assert.match(img.properties.style, /(^|;)--img-w:640;--img-h:960$/);
});

test('rehypeImagePlaceholder: リンク内の画像にも実寸の CSS 変数を付ける', () => {
  const img = transformImage('/img/plum.webp', { href: '/img/plum.webp' });
  assert.match(img.properties.style, /(^|;)--img-w:640;--img-h:960$/);
});

test('rehypeImagePlaceholder: 外部 URL や存在しない画像には実寸を付けない', () => {
  assert.doesNotMatch(
    String(transformImage('https://example.com/a.webp').properties.style),
    /--img-w/,
  );
  assert.doesNotMatch(String(transformImage('/img/none.webp').properties.style), /--img-w/);
});

test('rehypeImagePlaceholder: 属性構文で付けた style を残し、後ろに置く', () => {
  const img = transformImage('/img/plum.webp', { style: 'opacity:0.5;' });
  assert.match(
    img.properties.style,
    /^--img-w:640;--img-h:960;opacity:0\.5$|;--img-w:640;--img-h:960;opacity:0\.5$/,
  );
  const linked = transformImage('/img/plum.webp', { href: '/', style: 'opacity:0.5' });
  assert.match(linked.properties.style, /;opacity:0\.5$/);
});
