import type { MarkdownNode, DocumentNode } from './types.js';

/**
 * Simple Markdown parser
 * Converts Markdown string to AST
 */
export function parse(markdown: string): DocumentNode {
  const lines = markdown.split('\n');
  const children: MarkdownNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const result = parseBlock(lines, i);
    if (result.node) {
      children.push(result.node);
    }
    i = result.nextIndex;
  }

  return { type: 'document', children };
}

interface ParseResult {
  node: MarkdownNode | null;
  nextIndex: number;
}

function parseBlock(lines: string[], startIndex: number): ParseResult {
  const line = lines[startIndex];

  // Empty line
  if (!line || line.trim() === '') {
    return { node: null, nextIndex: startIndex + 1 };
  }

  // Thematic break
  if (/^[-*_]{3,}$/.test(line.trim())) {
    return { node: { type: 'thematicBreak' }, nextIndex: startIndex + 1 };
  }

  // Heading
  const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
  if (headingMatch) {
    const depth = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6;
    return {
      node: {
        type: 'heading',
        depth,
        children: parseInline(headingMatch[2]),
      },
      nextIndex: startIndex + 1,
    };
  }

  // Code block
  if (line.startsWith('```')) {
    return parseCodeBlock(lines, startIndex);
  }

  // Table
  if (line.includes('|')) {
    const tableResult = tryParseTable(lines, startIndex);
    if (tableResult.node) {
      return tableResult;
    }
  }

  // Unordered list
  if (/^[-*+]\s/.test(line)) {
    return parseList(lines, startIndex, false);
  }

  // Ordered list
  if (/^\d+\.\s/.test(line)) {
    return parseList(lines, startIndex, true);
  }

  // Task list
  if (/^[-*+]\s\[([ xX])\]\s/.test(line)) {
    return parseTaskList(lines, startIndex);
  }

  // Blockquote
  if (line.startsWith('> ')) {
    return parseBlockquote(lines, startIndex);
  }

  // Paragraph
  return parseParagraph(lines, startIndex);
}

function parseCodeBlock(lines: string[], startIndex: number): ParseResult {
  const startLine = lines[startIndex];
  const language = startLine.slice(3).trim() || undefined;
  const codeLines: string[] = [];
  let i = startIndex + 1;

  while (i < lines.length && !lines[i].startsWith('```')) {
    codeLines.push(lines[i]);
    i++;
  }

  return {
    node: {
      type: 'codeBlock',
      language,
      value: codeLines.join('\n'),
    },
    nextIndex: i + 1,
  };
}

function parseList(lines: string[], startIndex: number, ordered: boolean): ParseResult {
  const items: MarkdownNode[] = [];
  let i = startIndex;
  const pattern = ordered ? /^\d+\.\s/ : /^[-*+]\s/;

  while (i < lines.length) {
    const line = lines[i];
    if (!line || line.trim() === '') break;
    if (!pattern.test(line)) break;

    const content = line.replace(pattern, '');
    items.push({
      type: 'listItem',
      children: parseInline(content),
    });
    i++;
  }

  return {
    node: {
      type: 'list',
      ordered,
      children: items,
    },
    nextIndex: i,
  };
}

function parseTaskList(lines: string[], startIndex: number): ParseResult {
  const items: MarkdownNode[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const line = lines[i];
    if (!line || line.trim() === '') break;

    const taskMatch = line.match(/^[-*+]\s\[([ xX])\]\s(.+)$/);
    if (!taskMatch) break;

    const checked = taskMatch[1].toLowerCase() === 'x';
    items.push({
      type: 'listItem',
      checked,
      children: parseInline(taskMatch[2]),
    });
    i++;
  }

  return {
    node: {
      type: 'list',
      ordered: false,
      children: items,
    },
    nextIndex: i,
  };
}

function parseBlockquote(lines: string[], startIndex: number): ParseResult {
  const content: string[] = [];
  let i = startIndex;

  while (i < lines.length && lines[i].startsWith('> ')) {
    content.push(lines[i].slice(2));
    i++;
  }

  const innerDoc = parse(content.join('\n'));

  return {
    node: {
      type: 'blockquote',
      children: innerDoc.children,
    },
    nextIndex: i,
  };
}

function tryParseTable(lines: string[], startIndex: number): ParseResult {
  const tableLines: string[] = [];
  let i = startIndex;

  while (i < lines.length && lines[i].includes('|')) {
    tableLines.push(lines[i]);
    i++;
  }

  if (tableLines.length < 2) {
    return { node: null, nextIndex: startIndex };
  }

  // Check if second line is separator
  if (!/^[-:|]+$/.test(tableLines[1].replace(/\s/g, ''))) {
    return { node: null, nextIndex: startIndex };
  }

  const headerCells = parseTableRow(tableLines[0]);
  const alignments = parseAlignments(tableLines[1]);
  const rows: MarkdownNode[] = [];

  // Header row
  rows.push({
    type: 'tableRow',
    isHeader: true,
    children: headerCells.map((cell, idx) => ({
      type: 'tableCell',
      align: alignments[idx],
      children: parseInline(cell),
    })) as MarkdownNode[],
  });

  // Body rows
  for (let j = 2; j < tableLines.length; j++) {
    const cells = parseTableRow(tableLines[j]);
    rows.push({
      type: 'tableRow',
      children: cells.map((cell, idx) => ({
        type: 'tableCell',
        align: alignments[idx],
        children: parseInline(cell),
      })) as MarkdownNode[],
    });
  }

  return {
    node: {
      type: 'table',
      children: rows,
    },
    nextIndex: i,
  };
}

function parseTableRow(line: string): string[] {
  return line
    .split('|')
    .map(cell => cell.trim())
    .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1 || idx === 0 && line.startsWith('|') && arr.length > 2 || !line.startsWith('|') && idx > 0);
}

function parseAlignments(line: string): Array<'left' | 'center' | 'right' | undefined> {
  return line.split('|').map(cell => {
    const trimmed = cell.trim();
    if (trimmed.startsWith(':') && trimmed.endsWith(':')) return 'center';
    if (trimmed.endsWith(':')) return 'right';
    if (trimmed.startsWith(':')) return 'left';
    return undefined;
  });
}

function parseParagraph(lines: string[], startIndex: number): ParseResult {
  const content: string[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const line = lines[i];
    if (!line || line.trim() === '') break;
    if (/^#{1,6}\s/.test(line)) break;
    if (line.startsWith('```')) break;
    if (/^[-*+]\s/.test(line)) break;
    if (/^\d+\.\s/.test(line)) break;
    if (line.startsWith('> ')) break;
    if (/^[-*_]{3,}$/.test(line.trim())) break;
    content.push(line);
    i++;
  }

  return {
    node: {
      type: 'paragraph',
      children: parseInline(content.join(' ')),
    },
    nextIndex: i,
  };
}

/**
 * Parse inline elements
 */
export function parseInline(text: string): MarkdownNode[] {
  const nodes: MarkdownNode[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    // Strong
    const strongMatch = remaining.match(/^\*\*(.+?)\*\*/);
    if (strongMatch) {
      nodes.push({
        type: 'strong',
        children: parseInline(strongMatch[1]),
      });
      remaining = remaining.slice(strongMatch[0].length);
      continue;
    }

    // Emphasis (must check after strong)
    const emMatch = remaining.match(/^\*(.+?)\*/);
    if (emMatch) {
      nodes.push({
        type: 'emphasis',
        children: parseInline(emMatch[1]),
      });
      remaining = remaining.slice(emMatch[0].length);
      continue;
    }

    // Strikethrough
    const strikeMatch = remaining.match(/^~~(.+?)~~/);
    if (strikeMatch) {
      nodes.push({
        type: 'strikethrough',
        children: parseInline(strikeMatch[1]),
      });
      remaining = remaining.slice(strikeMatch[0].length);
      continue;
    }

    // Inline code
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      nodes.push({
        type: 'code',
        value: codeMatch[1],
      });
      remaining = remaining.slice(codeMatch[0].length);
      continue;
    }

    // Image
    const imgMatch = remaining.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
    if (imgMatch) {
      nodes.push({
        type: 'image',
        alt: imgMatch[1],
        url: imgMatch[2],
      });
      remaining = remaining.slice(imgMatch[0].length);
      continue;
    }

    // Link
    const linkMatch = remaining.match(/^\[([^\]]+)\]\(([^)]+)\)/);
    if (linkMatch) {
      nodes.push({
        type: 'link',
        url: linkMatch[2],
        children: parseInline(linkMatch[1]),
      });
      remaining = remaining.slice(linkMatch[0].length);
      continue;
    }

    // Plain text - find next special character
    const nextSpecial = remaining.search(/[*_~`\[!]/);
    if (nextSpecial === -1) {
      nodes.push({ type: 'text', value: remaining });
      break;
    }

    if (nextSpecial === 0) {
      // Escaped or unhandled, take one char
      nodes.push({ type: 'text', value: remaining[0] });
      remaining = remaining.slice(1);
      continue;
    }

    nodes.push({ type: 'text', value: remaining.slice(0, nextSpecial) });
    remaining = remaining.slice(nextSpecial);
  }

  return nodes;
}
