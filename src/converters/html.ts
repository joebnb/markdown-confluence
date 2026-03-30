import type { MarkdownNode, Converter } from '../types.js';
import { escapeXml } from '../utils.js';

/**
 * Convert AST node to standard HTML
 */
export function convertNodeToHtml(node: MarkdownNode): string {
  const converter = htmlConverters[node.type];
  if (!converter) {
    // Unknown node type, return empty
    return '';
  }
  return converter(node as never, (children) => children.map(convertNodeToHtml).join(''));
}

/**
 * Convert Markdown string to HTML
 */
export function markdownToHtml(markdown: string): string {
  const { parse } = await import('../parser.js');
  const ast = parse(markdown);
  return convertNodeToHtml(ast);
}

/**
 * HTML converter registry
 */
const htmlConverters: Record<string, Converter> = {
  document: (node, convertChildren) => {
    const doc = node as { children: MarkdownNode[] };
    return convertChildren(doc.children);
  },

  heading: (node, convertChildren) => {
    const h = node as { depth: number; children: MarkdownNode[] };
    return `<h${h.depth}>${convertChildren(h.children)}</h${h.depth}>`;
  },

  paragraph: (node, convertChildren) => {
    const p = node as { children: MarkdownNode[] };
    return `<p>${convertChildren(p.children)}</p>`;
  },

  text: (node) => {
    const t = node as { value: string };
    return escapeXml(t.value);
  },

  strong: (node, convertChildren) => {
    const s = node as { children: MarkdownNode[] };
    return `<strong>${convertChildren(s.children)}</strong>`;
  },

  emphasis: (node, convertChildren) => {
    const e = node as { children: MarkdownNode[] };
    return `<em>${convertChildren(e.children)}</em>`;
  },

  strikethrough: (node, convertChildren) => {
    const s = node as { children: MarkdownNode[] };
    return `<del>${convertChildren(s.children)}</del>`;
  },

  code: (node) => {
    const c = node as { value: string };
    return `<code>${escapeXml(c.value)}</code>`;
  },

  codeBlock: (node) => {
    const cb = node as { language?: string; value: string };
    const lang = cb.language || '';
    const langAttr = lang ? ` class="language-${lang}"` : '';
    return `<pre><code${langAttr}>${escapeXml(cb.value)}</code></pre>`;
  },

  link: (node, convertChildren) => {
    const l = node as { url: string; children: MarkdownNode[] };
    const text = convertChildren(l.children);
    return `<a href="${escapeXml(l.url)}">${text}</a>`;
  },

  image: (node) => {
    const img = node as { url: string; alt?: string };
    const alt = img.alt ? escapeXml(img.alt) : '';
    return `<img src="${escapeXml(img.url)}" alt="${alt}">`;
  },

  list: (node, convertChildren) => {
    const list = node as { ordered: boolean; children: MarkdownNode[] };
    const tag = list.ordered ? 'ol' : 'ul';
    return `<${tag}>${convertChildren(list.children)}</${tag}>`;
  },

  listItem: (node, convertChildren) => {
    const li = node as { children: MarkdownNode[]; checked?: boolean };
    const content = convertChildren(li.children);

    if (li.checked !== undefined) {
      // Task list item - render as checkbox
      const checkedAttr = li.checked ? ' checked' : '';
      return `<li><input type="checkbox" disabled${checkedAttr}> ${content}</li>`;
    }

    return `<li>${content}</li>`;
  },

  blockquote: (node, convertChildren) => {
    const bq = node as { children: MarkdownNode[] };
    return `<blockquote>${convertChildren(bq.children)}</blockquote>`;
  },

  thematicBreak: () => {
    return '<hr>';
  },

  table: (node, convertChildren) => {
    const table = node as { children: MarkdownNode[] };
    // First row is header, rest are body
    const rows = table.children;
    if (rows.length === 0) {
      return '<table></table>';
    }

    const headerRows = rows.filter((r: MarkdownNode) => 'isHeader' in r && (r as { isHeader?: boolean }).isHeader);
    const bodyRows = rows.filter((r: MarkdownNode) => !('isHeader' in r && (r as { isHeader?: boolean }).isHeader));

    const thead = headerRows.length > 0
      ? `<thead>${headerRows.map(r => convertNodeToHtml(r)).join('')}</thead>`
      : '';
    const tbody = bodyRows.length > 0
      ? `<tbody>${bodyRows.map(r => convertNodeToHtml(r)).join('')}</tbody>`
      : '';

    return `<table>${thead}${tbody}</table>`;
  },

  tableRow: (node, convertChildren) => {
    const tr = node as { children: MarkdownNode[]; isHeader?: boolean };
    const content = convertChildren(tr.children);
    return `<tr>${content}</tr>`;
  },

  tableCell: (node, convertChildren) => {
    const tc = node as { children: MarkdownNode[]; align?: 'left' | 'center' | 'right'; isHeader?: boolean };
    const content = convertChildren(tc.children);

    // Check if this cell is in a header row by looking at parent context
    // For simplicity, we use the isHeader flag set during parsing
    const cellTag = tc.isHeader ? 'th' : 'td';
    const style = tc.align ? ` style="text-align: ${tc.align}"` : '';
    return `<${cellTag}${style}>${content}</${cellTag}>`;
  },
};

export default htmlConverters;
