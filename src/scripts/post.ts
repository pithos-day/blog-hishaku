/**
 * 記事ページ (post/[...slug]) の表示強化。
 * 外部リンクの新規タブ、見出しレベル表示、スムーズスクロール、
 * タブ / スポイザー / コードブロック操作など。
 * 各強化は関数 1 つに分かれており、initPostEnhancements が順に呼ぶ。
 */
import { t } from '@/i18n';
import { siteConfig } from '@/lib/config';

/** 外部リンクを新規タブで開く */
const setupExternalLinks = (): void => {
  for (const anchor of document.querySelectorAll<HTMLAnchorElement>('.prose a[href]')) {
    const href = anchor.getAttribute('href') ?? '';
    if (/^(https?:)?\/\//.test(href)) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
  }
};

/** 見出しにレベル表示用の data-level を付与 */
const setupHeadingLevels = (): void => {
  for (const heading of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    heading.setAttribute('data-level', `H${heading.tagName[1]}`);
  }
};

/** 見出しアンカーのスムーススクロール */
const setupSmoothScroll = (): void => {
  for (const anchor of document.querySelectorAll<HTMLAnchorElement>(
    'a.anchor-link[href^="#"], .post-toc a[href^="#"]',
  )) {
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      const target = document.getElementById(decodeURIComponent(anchor.hash.slice(1)));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        history.pushState(null, '', anchor.hash);
      }
    });
  }
};

/**
 * タブグループ直下の見出しとパネル。
 * パネルの中に入れ子のタブグループがあるため、子孫全体ではなく直下だけを拾う
 * (子孫まで拾うと内側のタブが混ざり、番号とパネルの対応がずれる)。
 */
const TAB_HEADER_SELECTOR = ':scope > .tab-headers > .tab-header';
const TAB_PANEL_SELECTOR = ':scope > .tab-panel';

/** ;;; タブの切替 */
const setupTabs = (): void => {
  for (const group of document.querySelectorAll('.tab-group')) {
    const headers = group.querySelectorAll<HTMLButtonElement>(TAB_HEADER_SELECTOR);
    const panels = group.querySelectorAll<HTMLElement>(TAB_PANEL_SELECTOR);
    headers.forEach((header, index) => {
      header.addEventListener('click', () => {
        headers.forEach((item, i) => {
          const active = i === index;
          item.classList.toggle('active', active);
          item.setAttribute('aria-selected', String(active));
        });
        panels.forEach((panel, i) => {
          panel.classList.toggle('active', i === index);
        });
      });
    });
  }
};

/** スポイザーのクリックで表示切替 */
const setupSpoilers = (): void => {
  for (const spoiler of document.querySelectorAll('.spoiler')) {
    spoiler.addEventListener('click', () => spoiler.classList.toggle('revealed'));
  }
};

/** lucide の zoom-in / x アイコン (Icon コンポーネントはクライアントで使えないため SVG を直接書く) */
const ZOOM_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg>';
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

/** アイコンだけのボタンを作る (読み上げ用のラベルは aria-label と title に入れる) */
const createIconButton = (className: string, label: string, icon: string): HTMLButtonElement => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = icon;
  return button;
};

/**
 * 比較スライダーの拡大表示。右上のズームボタンで、比較できる状態のまま <dialog> に移して大きく表示する。
 * dialog は figure の中に置くため、figure の --compare-pos と .prose 配下のスタイルをそのまま引き継ぐ。
 * 閉じたら枠を figure の先頭 (もとの位置) に戻す。
 */
const setupImageCompareZoom = (figure: HTMLElement, frame: HTMLElement): void => {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-compare-dialog';
  dialog.setAttribute('aria-label', t('compare.zoom'));
  const closeButton = createIconButton('lightbox-close', t('common.close'), CLOSE_ICON);
  dialog.append(closeButton);
  figure.append(dialog);

  const zoomButton = createIconButton('image-compare-zoom', t('compare.zoom'), ZOOM_ICON);
  frame.append(zoomButton);

  zoomButton.addEventListener('click', () => {
    dialog.prepend(frame);
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  });
  closeButton.addEventListener('click', () => dialog.close());
  // 枠の外 (backdrop) のクリックで閉じる
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    figure.prepend(frame);
    document.body.style.overflow = '';
    zoomButton.focus({ preventScroll: true });
  });
};

/**
 * {% compare %} の画像比較: スライダーの値をバーの位置 (--compare-pos) に反映する。
 * 画像を押すとその位置へバーが移り、そのままドラッグできる。押した位置から値を求めるのは、
 * range の標準のポインター操作がつまみからしかドラッグできないブラウザ (iOS Safari など) があるため。
 * 右クリックは奪わず、その位置に見えている画像のコンテキストメニューを出す
 * (after は clip-path で隠れた側にはイベントが届かない)。
 * キーボード操作とスクリーンリーダーは、見えない range 入力の標準の挙動に任せる。
 */
const setupImageCompare = (): void => {
  for (const figure of document.querySelectorAll<HTMLElement>('.image-compare')) {
    const frame = figure.querySelector<HTMLElement>('.image-compare-frame');
    const range = figure.querySelector<HTMLInputElement>('.image-compare-range');
    if (!frame || !range) continue;
    const sync = () => figure.style.setProperty('--compare-pos', `${range.value}%`);
    const setFromPointer = (event: PointerEvent) => {
      const rect = frame.getBoundingClientRect();
      const percent = ((event.clientX - rect.left) / rect.width) * 100;
      range.value = String(Math.min(100, Math.max(0, percent)));
      sync();
    };
    range.addEventListener('input', sync);
    frame.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return; // 右クリックはコンテキストメニューに任せる
      if ((event.target as Element).closest('button')) return; // ズームボタン
      frame.setPointerCapture(event.pointerId);
      setFromPointer(event);
    });
    frame.addEventListener('pointermove', (event) => {
      if (frame.hasPointerCapture(event.pointerId)) setFromPointer(event);
    });
    // マウスで押したまま動かしたときに、画像のドラッグ&ドロップを始めない
    frame.addEventListener('dragstart', (event) => event.preventDefault());
    setupImageCompareZoom(figure, frame);
    // 戻る操作でブラウザが入力値を復元した場合にも、バーの位置を値に合わせる
    sync();
  }
};

/** コードブロック強化: 折りたたみ・コピー・全画面 */
const setupCodeBlocks = (): void => {
  for (const frame of document.querySelectorAll<HTMLElement>('.code-frame')) {
    const code = frame.querySelector('code');
    if (!code) continue;

    const setFolded = (folded: boolean) => {
      frame.classList.toggle('code-frame--folded', folded);
      const toggle = frame.querySelector<HTMLButtonElement>('.frame-btn-fold');
      if (toggle) {
        const label = folded ? t('code.expand') : t('code.collapse');
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
        toggle.setAttribute('aria-expanded', String(!folded));
      }
    };

    frame.querySelector('.frame-btn-fold')?.addEventListener('click', () => {
      setFolded(!frame.classList.contains('code-frame--folded'));
    });
    frame.querySelector('.fold-overlay')?.addEventListener('click', () => setFolded(false));

    const copyButton = frame.querySelector<HTMLButtonElement>('.frame-btn-copy');
    if (copyButton) {
      let resetTimer: ReturnType<typeof setTimeout> | undefined;
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code.textContent ?? '');
        } catch {
          return; // クリップボードが使えない環境
        }
        copyButton.classList.add('is-copied');
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyButton.classList.remove('is-copied');
        }, 2000);
      });
    }

    frame.querySelector('.frame-btn-full')?.addEventListener('click', () => {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else {
        void frame.requestFullscreen();
      }
    });
  }
};

export const initPostEnhancements = (): void => {
  // 呼び出し元 (astro.config.mjs) と同じ content という名前で参照する
  const content = siteConfig.content;

  if (content.addBlankTarget) setupExternalLinks();
  if (content.addHeadingLevel) setupHeadingLevels();
  if (content.smoothScroll) setupSmoothScroll();
  setupTabs();
  setupSpoilers();
  setupImageCompare();
  if (content.enhanceCodeBlock) setupCodeBlocks();
};
