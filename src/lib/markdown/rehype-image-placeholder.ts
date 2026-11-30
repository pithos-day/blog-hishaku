/**
 * Rehype プラグイン: 本文画像を figure でラップし、alt をキャプション表示する。
 * - `loading="lazy"` / `decoding="async"` を付与
 * - alt がある場合は figcaption を生成 (JS 無効でも CSS 表示のみなので常に有効)
 * - <a> 内の画像はリンクを壊さないよう figure ラップせず属性のみ付与
 * - figure のみで構成された <p> を unwrap (不正な <p><figure> 入れ子を解消)
 * - .cache/lqips.json があれば背景グラデーション (LQIP) を付与
 * - サイト内の画像には実寸を CSS 変数 (--img-w / --img-h) で付与し、読み込み前から枠を作る
 *   (枠が 0×0 のままだと LQIP が見えない)
 */
import type { Element, Root, Text } from 'hast';
import { SKIP, visit } from 'unist-util-visit';
import { getLocalImageSize, imageSizeStyle } from '../image-size';
import { getLqipGradient } from '../lqip';

/**
 * LQIP の背景と実寸の CSS 変数を、img にもともとある style (属性構文の `{style="..."}` など) に足した値。
 * もとの style は後ろに置き、同じプロパティを書いた場合は書いた側を優先する。
 * どれも無ければ undefined
 */
function placeholderStyle(
  node: Element,
  gradient: string | undefined,
  src: string,
): string | undefined {
  const size = getLocalImageSize(src);
  const existing = typeof node.properties.style === 'string' ? node.properties.style.trim() : '';
  const declarations = [
    gradient ? `background-image:${gradient}` : '',
    size ? imageSizeStyle(size) : '',
    existing.replace(/;+$/, ''),
  ].filter(Boolean);
  return declarations.length > 0 ? declarations.join(';') : undefined;
}

export function rehypeImagePlaceholder() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'img') return;
      if (index === undefined || !parent) return;

      // 既に figure 内 (カスタムコンポーネント等) ならスキップ
      if (parent.type === 'element' && parent.tagName === 'figure') return;

      const existingClass = Array.isArray(node.properties.class)
        ? node.properties.class.join(' ')
        : String(node.properties.class ?? '');

      const src = typeof node.properties.src === 'string' ? node.properties.src : '';

      if (parent.type === 'element' && parent.tagName === 'a') {
        node.properties = {
          ...node.properties,
          loading: 'lazy',
          decoding: 'async',
        };
        // 背景に敷くのは表示する画像の色なので、リンク先ではなく src から引く
        // (外部ページへのリンクでも LQIP を付ける)
        const linkedStyle = placeholderStyle(node, getLqipGradient(src), src);
        if (linkedStyle) {
          node.properties.style = linkedStyle;
        }
        return;
      }

      const gradient = getLqipGradient(src);

      node.properties = {
        ...node.properties,
        loading: 'lazy',
        decoding: 'async',
        class: `${existingClass} markdown-image`.trim(),
      };
      const style = placeholderStyle(node, gradient, src);
      if (style) {
        node.properties.style = style;
      }

      const alt = typeof node.properties.alt === 'string' ? node.properties.alt.trim() : '';
      const caption: Element | null = alt
        ? {
            type: 'element',
            tagName: 'figcaption',
            properties: { class: 'markdown-image-caption' },
            children: [{ type: 'text', value: alt }],
          }
        : null;

      const wrapper: Element = {
        type: 'element',
        tagName: 'figure',
        properties: { class: 'markdown-image-wrapper' },
        children: caption ? [node, caption] : [node],
      };

      parent.children[index] = wrapper;
    });

    // figure のみを含む <p> を unwrap し、<p><figure> の不正入れ子を解消する
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'p' || index === undefined || !parent) return;

      const meaningful = node.children.filter(
        (child) => !(child.type === 'text' && (child as Text).value.trim() === ''),
      );
      if (
        meaningful.length > 0 &&
        meaningful.every(
          (child) => child.type === 'element' && (child as Element).tagName === 'figure',
        )
      ) {
        parent.children.splice(index, 1, ...node.children);
        return [SKIP, index] as const;
      }
    });
  };
}
