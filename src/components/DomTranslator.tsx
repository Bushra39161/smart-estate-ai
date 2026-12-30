import React, { useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useApp } from '../context/AppContext';
import { translateToUrdu } from '../i18n/urDictionary';

const TRANSLATED_ATTRS = ['placeholder', 'title', 'aria-label'] as const;
type TranslatedAttr = (typeof TRANSLATED_ATTRS)[number];

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'PATH']);

// Reversible storage so switching Urdu -> English restores every exact original string
const originalTextMap = new WeakMap<Text, string>();
const translatedTextNodes = new Set<Text>();
const originalAttrMap = new WeakMap<Element, Partial<Record<TranslatedAttr, string>>>();
const translatedElements = new Set<Element>();

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  let curr: Element | null = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (curr.hasAttribute('data-no-translate')) return true;
    if (curr.classList?.contains('leaflet-control-attribution')) return true;
    curr = curr.parentElement;
  }
  return false;
}

function applyUrduToTextNode(node: Text): void {
  const parent = node.parentElement;
  if (!parent || shouldSkipElement(parent)) return;

  const currentVal = node.nodeValue ?? '';
  if (!currentVal.trim()) return;

  const translated = translateToUrdu(currentVal);
  if (!translated || translated === currentVal) return;

  if (!originalTextMap.has(node)) {
    originalTextMap.set(node, currentVal);
  }
  translatedTextNodes.add(node);
  node.nodeValue = translated;
}

function applyUrduToElementAttrs(el: Element): void {
  if (shouldSkipElement(el)) return;
  const tag = el.tagName;
  const inputType = tag === 'INPUT' ? (el as HTMLInputElement).type : '';

  for (const attr of TRANSLATED_ATTRS) {
    if (attr === 'placeholder' && (inputType === 'email' || inputType === 'password' || inputType === 'tel' || inputType === 'url')) {
      continue;
    }
    const raw = el.getAttribute(attr);
    if (!raw || !raw.trim()) continue;
    const translated = translateToUrdu(raw);
    if (!translated || translated === raw) continue;

    let saved = originalAttrMap.get(el);
    if (!saved) {
      saved = {};
      originalAttrMap.set(el, saved);
    }
    if (saved[attr] === undefined) {
      saved[attr] = raw;
    }
    translatedElements.add(el);
    el.setAttribute(attr, translated);
  }
}

function walkAndApplyUrdu(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    applyUrduToTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const rootEl = root as Element;
  if (shouldSkipElement(rootEl)) return;

  applyUrduToElementAttrs(rootEl);

  const walker = document.createTreeWalker(
    rootEl,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          if (SKIP_TAGS.has(el.tagName) || el.hasAttribute('data-no-translate') || el.classList?.contains('leaflet-control-attribution')) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );

  let current: Node | null = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      applyUrduToTextNode(current as Text);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      applyUrduToElementAttrs(current as Element);
    }
    current = walker.nextNode();
  }
}

function restoreEnglishAll(): void {
  translatedTextNodes.forEach((node) => {
    const original = originalTextMap.get(node);
    if (original !== undefined && node.isConnected) {
      node.nodeValue = original;
    }
  });
  translatedTextNodes.clear();

  translatedElements.forEach((el) => {
    const saved = originalAttrMap.get(el);
    if (saved && el.isConnected) {
      for (const attr of TRANSLATED_ATTRS) {
        const val = saved[attr];
        if (val !== undefined) {
          el.setAttribute(attr, val);
        }
      }
    }
  });
  translatedElements.clear();
}

export const DomTranslator: React.FC = () => {
  const { language } = useLanguage();
  const { page } = useApp();

  useEffect(() => {
    const root = document.getElementById('root') ?? document.body;

    if (language === 'en') {
      restoreEnglishAll();
      return;
    }

    let isApplying = false;

    const run = (target: Node) => {
      if (isApplying) return;
      isApplying = true;
      try {
        walkAndApplyUrdu(target);
      } finally {
        isApplying = false;
      }
    };

    // Initial full pass across active page & layout
    run(root);

    // Quick follow-up pass for async hydrated content (API properties, modals, charts)
    const timer = window.setTimeout(() => run(root), 120);

    const observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
            const textNode = m.target as Text;
            // Clear stale original snapshot if React updated dynamic counter text
            const val = textNode.nodeValue ?? '';
            if (!/[\u0600-\u06FF]/.test(val)) {
              originalTextMap.delete(textNode);
            }
            applyUrduToTextNode(textNode);
          } else if (m.type === 'childList') {
            m.addedNodes.forEach((node) => walkAndApplyUrdu(node));
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            applyUrduToElementAttrs(m.target as Element);
          }
        }
      } finally {
        isApplying = false;
      }
    });

    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATED_ATTRS],
    });

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [language, page]);

  return null;
};
