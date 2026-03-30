import type { MarkdownNode, Converter, ConvertOptions } from '../types.js';
import { escapeXml } from '../utils.js';

/**
 * Convert AST node to Confluence Storage Format
 */
export function convertNode(node: MarkdownNode, options: ConvertOptions = {}): string {
  const converter = converters[node.type];
  if (!converter) {
    // Unknown node type, return empty
    return '';
  }
  return converter(node as never, (children) => children.map(c => convertNode(c, options)).join(''));
}

/**
 * Convert children nodes
 */
function convertChildren(children: MarkdownNode[], options: ConvertOptions): string {
  return children.map(c => convertNode(c, options)).join('');
}

/**
 * Converter registry
 */
const converters: Record<string, Converter> = {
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
    return `<s>${convertChildren(s.children)}</s>`;
  },

  code: (node) => {
    const c = node as { value: string };
    return `<code>${escapeXml(c.value)}</code>`;
  },

  codeBlock: (node) => {
    const cb = node as { language?: string; value: string };
    const lang = cb.language || 'none';
    const codeContent = cb.value;

    return `<ac:structured-macro ac:name="code">
  <ac:parameter ac:name="language">${lang}</ac:parameter>
  <ac:plain-text-body><![CDATA[${codeContent}]]></ac:plain-text-body>
</ac:structured-macro>`;
  },

  link: (node, convertChildren) => {
    const l = node as { url: string; children: MarkdownNode[] };
    const text = convertChildren(l.children);
    const isExternal = l.url.startsWith('http://') || l.url.startsWith('https://');

    if (isExternal) {
      return `<a href="${escapeXml(l.url)}">${text}</a>`;
    }

    // Internal link
    return `<ac:link><ri:page ri:content-title="${escapeXml(l.url)}"/><ac:plain-text-link-body><![CDATA[${text}]]></ac:plain-text-link-body></ac:link>`;
  },

  image: (node) => {
    const img = node as { url: string; alt?: string };
    const isExternal = img.url.startsWith('http://') || img.url.startsWith('https://');

    const srcElement = isExternal
      ? `<url>${escapeXml(img.url)}</url>`
      : `<ri:attachment ri:filename="${escapeXml(img.url)}"/>`;

    const caption = img.alt ? `<ac:caption>${escapeXml(img.alt)}</ac:caption>` : '';

    return `<ac:image>${srcElement}${caption}</ac:image>`;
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
      // Task list item
      const checkedAttr = li.checked ? 'ac:checkbox="true"' : '';
      return `<li ${checkedAttr}><span class="placeholder-inline-tasks">${content}</span></li>`;
    }

    return `<li>${content}</li>`;
  },

  blockquote: (node, convertChildren) => {
    const bq = node as { children: MarkdownNode[] };
    return `<blockquote>${convertChildren(bq.children)}</blockquote>`;
  },

  thematicBreak: () => {
    return '<hr/>';
  },

  table: (node, convertChildren) => {
    const table = node as { children: MarkdownNode[] };
    return `<table><tbody>${convertChildren(table.children)}</tbody></table>`;
  },

  tableRow: (node, convertChildren) => {
    const tr = node as { children: MarkdownNode[] };
    return `<tr>${convertChildren(tr.children)}</tr>`;
  },

  tableCell: (node, convertChildren) => {
    const tc = node as { children: MarkdownNode[]; align?: 'left' | 'center' | 'right' };
    const content = convertChildren(tc.children);

    // Check if parent row is header
    const style = tc.align ? ` style="text-align: ${tc.align}"` : '';
    return `<td${style}>${content}</td>`;
  },
};

export default converters;
