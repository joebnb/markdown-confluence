/**
 * Markdown Generator
 * Converts AST (MarkdownNode) to Markdown string
 */

import type { MarkdownNode, DocumentNode, ReverseConvertOptions } from '../types.js';

/**
 * Generate Markdown from AST
 */
export function generateMarkdown(ast: DocumentNode, options: ReverseConvertOptions = {}): string {
  const context: GeneratorContext = {
    options,
    indentSize: options.markdown?.indentSize ?? 2,
    useAsterisks: options.markdown?.useAsterisks ?? true,
    codeBlockStyle: options.markdown?.codeBlockStyle ?? 'fenced',
    listDepth: 0,
    inTable: false,
  };

  // Trim leading newlines only (preserve leading spaces which might be code block indentation)
  const result = generateChildren(ast.children, context);
  return result.replace(/^\n+/, '');
}

interface GeneratorContext {
  options: ReverseConvertOptions;
  indentSize: number;
  useAsterisks: boolean;
  codeBlockStyle: 'fenced' | 'indented';
  listDepth: number;
  inTable: boolean;
}

/**
 * Generator registry
 */
const generators: Record<string, (node: MarkdownNode, ctx: GeneratorContext) => string> = {
  document: generateDocument,
  heading: generateHeading,
  paragraph: generateParagraph,
  text: generateText,
  strong: generateStrong,
  emphasis: generateEmphasis,
  strikethrough: generateStrikethrough,
  code: generateInlineCode,
  codeBlock: generateCodeBlock,
  link: generateLink,
  image: generateImage,
  list: generateList,
  listItem: generateListItem,
  blockquote: generateBlockquote,
  thematicBreak: generateThematicBreak,
  table: generateTable,
  tableRow: generateTableRow,
  tableCell: generateTableCell,
};

/**
 * Generate Markdown for a single node
 */
function generateNode(node: MarkdownNode, ctx: GeneratorContext): string {
  const generator = generators[node.type];
  if (!generator) {
    return '';
  }
  return generator(node, ctx);
}

/**
 * Generate Markdown for children nodes
 */
function generateChildren(children: MarkdownNode[], ctx: GeneratorContext): string {
  return children.map(child => generateNode(child, ctx)).join('');
}

/**
 * Document node
 */
function generateDocument(node: MarkdownNode, ctx: GeneratorContext): string {
  const doc = node as DocumentNode;
  return generateChildren(doc.children, ctx);
}

/**
 * Heading node
 */
function generateHeading(node: MarkdownNode, ctx: GeneratorContext): string {
  const h = node as { depth: number; children: MarkdownNode[] };
  const prefix = '#'.repeat(h.depth) + ' ';
  const content = generateChildren(h.children, ctx);
  return prefix + content + '\n\n';
}

/**
 * Paragraph node
 */
function generateParagraph(node: MarkdownNode, ctx: GeneratorContext): string {
  const p = node as { children: MarkdownNode[] };
  const content = generateChildren(p.children, ctx);
  if (ctx.inTable) {
    return content;
  }
  return content.trim() + '\n\n';
}

/**
 * Text node
 */
function generateText(node: MarkdownNode, ctx: GeneratorContext): string {
  const t = node as { value: string };
  // Escape special Markdown characters
  return escapeMarkdown(t.value, ctx);
}

/**
 * Strong node
 */
function generateStrong(node: MarkdownNode, ctx: GeneratorContext): string {
  const s = node as { children: MarkdownNode[] };
  const content = generateChildren(s.children, ctx);
  const marker = ctx.useAsterisks ? '**' : '__';
  return marker + content + marker;
}

/**
 * Emphasis node
 */
function generateEmphasis(node: MarkdownNode, ctx: GeneratorContext): string {
  const e = node as { children: MarkdownNode[] };
  const content = generateChildren(e.children, ctx);
  const marker = ctx.useAsterisks ? '*' : '_';
  return marker + content + marker;
}

/**
 * Strikethrough node
 */
function generateStrikethrough(node: MarkdownNode, ctx: GeneratorContext): string {
  const s = node as { children: MarkdownNode[] };
  const content = generateChildren(s.children, ctx);
  return '~~' + content + '~~';
}

/**
 * Inline code node
 */
function generateInlineCode(node: MarkdownNode, _ctx: GeneratorContext): string {
  const c = node as { value: string };
  return '`' + c.value + '`';
}

/**
 * Code block node
 */
function generateCodeBlock(node: MarkdownNode, ctx: GeneratorContext): string {
  const cb = node as { language?: string; value: string };

  if (ctx.codeBlockStyle === 'indented') {
    const lines = cb.value.split('\n');
    return lines.map(line => '    ' + line).join('\n') + '\n\n';
  }

  const lang = cb.language || '';
  return '```' + lang + '\n' + cb.value + '\n```\n\n';
}

/**
 * Link node
 */
function generateLink(node: MarkdownNode, ctx: GeneratorContext): string {
  const l = node as { url: string; children: MarkdownNode[] };
  const text = generateChildren(l.children, ctx);
  return '[' + text + '](' + l.url + ')';
}

/**
 * Image node
 */
function generateImage(node: MarkdownNode, _ctx: GeneratorContext): string {
  const img = node as { url: string; alt?: string };
  const alt = img.alt || '';
  return '![' + alt + '](' + img.url + ')';
}

/**
 * List node
 */
function generateList(node: MarkdownNode, ctx: GeneratorContext): string {
  const list = node as { ordered: boolean; children: MarkdownNode[] };
  const newCtx = { ...ctx, listDepth: ctx.listDepth + 1 };

  // Pass ordered flag to list items
  const items = list.children.map(child => {
    // Mark the item with the ordered flag
    const item = child as { children: MarkdownNode[]; checked?: boolean; ordered?: boolean };
    item.ordered = list.ordered;
    return generateNode(child, newCtx);
  }).join('');

  return items + (ctx.listDepth === 0 ? '\n' : '');
}

/**
 * List item node
 */
function generateListItem(node: MarkdownNode, ctx: GeneratorContext): string {
  const li = node as { children: MarkdownNode[]; checked?: boolean; ordered?: boolean };
  const indent = ' '.repeat((ctx.listDepth - 1) * ctx.indentSize);

  // Task list item
  if (li.checked !== undefined) {
    const checkbox = li.checked ? '[x]' : '[ ]';
    const content = generateChildren(li.children, ctx).trim();
    return indent + '- ' + checkbox + ' ' + content + '\n';
  }

  const content = generateChildren(li.children, ctx).trim();

  // Use ordered marker if parent list is ordered
  const marker = li.ordered ? '1.' : '-';

  return indent + marker + ' ' + content + '\n';
}

/**
 * Blockquote node
 */
function generateBlockquote(node: MarkdownNode, ctx: GeneratorContext): string {
  const bq = node as { children: MarkdownNode[] };
  const content = generateChildren(bq.children, ctx);
  const lines = content.trim().split('\n');
  return lines.map(line => '> ' + line).join('\n') + '\n\n';
}

/**
 * Thematic break node
 */
function generateThematicBreak(_node: MarkdownNode, _ctx: GeneratorContext): string {
  return '---\n\n';
}

/**
 * Table node
 */
function generateTable(node: MarkdownNode, ctx: GeneratorContext): string {
  const table = node as { children: MarkdownNode[] };
  const newCtx = { ...ctx, inTable: true };

  const rows = table.children;
  if (rows.length === 0) return '';

  const result: string[] = [];

  // Generate header row
  const headerRow = rows.find(r => (r as { isHeader?: boolean }).isHeader);
  if (headerRow) {
    result.push(generateNode(headerRow, newCtx));
    // Generate separator
    const headerCells = (headerRow as { children: MarkdownNode[] }).children;
    const separator = '|' + headerCells.map(_ => '---').join('|') + '|';
    result.push(separator);
  }

  // Generate body rows
  for (const row of rows) {
    if ((row as { isHeader?: boolean }).isHeader) continue;
    result.push(generateNode(row, newCtx));
  }

  return result.join('\n') + '\n\n';
}

/**
 * Table row node
 */
function generateTableRow(node: MarkdownNode, ctx: GeneratorContext): string {
  const tr = node as { children: MarkdownNode[] };
  const cells = tr.children.map(cell => generateNode(cell, ctx));
  return '|' + cells.join('|') + '|';
}

/**
 * Table cell node
 */
function generateTableCell(node: MarkdownNode, ctx: GeneratorContext): string {
  const tc = node as { children: MarkdownNode[] };
  return generateChildren(tc.children, ctx).trim();
}

/**
 * Escape special Markdown characters in text
 */
function escapeMarkdown(text: string, _ctx: GeneratorContext): string {
  // Only escape characters that would affect Markdown parsing
  // Be conservative to avoid over-escaping
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, ' '); // Newlines in text become spaces
}

/**
 * Unescape Markdown characters (for round-trip)
 */
function unescapeMarkdown(text: string): string {
  return text.replace(/\\([\\`*_{}\[\]()#+\-.!])/g, '$1');
}

export default generateMarkdown;
