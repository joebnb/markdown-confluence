/**
 * Confluence Storage Format (XHTML) Parser
 * Converts Confluence XHTML to AST (MarkdownNode)
 */

import type { MarkdownNode, DocumentNode } from '../types.js';
import { unescapeXml, extractCdata } from '../utils.js';

/**
 * Parse Confluence Storage Format XHTML to AST
 */
export function parseConfluence(xhtml: string): DocumentNode {
    const children: MarkdownNode[] = [];
    let remaining = xhtml.trim();

    while (remaining.length > 0) {
        const result = parseNext(remaining);
        if (result.node) {
            if (Array.isArray(result.node)) {
                children.push(...result.node);
            } else {
                children.push(result.node);
            }
        }
        remaining = result.remaining.trim();
    }

    return { type: 'document', children };
}

interface ParseResult {
    node: MarkdownNode | MarkdownNode[] | null;
    remaining: string;
}

/**
 * Parse the next element from the XHTML string
 */
function parseNext(xhtml: string): ParseResult {
    const trimmed = xhtml.trim();
    if (!trimmed) {
        return { node: null, remaining: '' };
    }

    // Handle CDATA sections
    if (trimmed.startsWith('<![CDATA[')) {
        const endIdx = trimmed.indexOf(']]>');
        if (endIdx !== -1) {
            const content = trimmed.slice(9, endIdx);
            return {
                node: { type: 'text', value: content },
                remaining: trimmed.slice(endIdx + 3),
            };
        }
    }

    // Text before any tag
    const textMatch = trimmed.match(/^([^<]+)/);
    if (textMatch) {
        const text = textMatch[1];
        return {
            node: text.trim() ? { type: 'text', value: unescapeXml(text) } : null,
            remaining: trimmed.slice(text.length),
        };
    }

    // Parse tag
    const tagMatch = trimmed.match(/^<(\/?)([\w:-]+)([^>]*)(\/?)>/);
    if (!tagMatch) {
        // Skip malformed content
        return { node: null, remaining: trimmed.slice(1) };
    }

    const [, isClosing, tagName, attrsStr, isSelfClosing] = tagMatch;
    const fullTag = tagMatch[0];

    // Skip closing tags (should be handled by parent parsers)
    if (isClosing) {
        return { node: null, remaining: trimmed.slice(fullTag.length) };
    }

    const attrs = parseAttributes(attrsStr);

    // Self-closing tags
    if (isSelfClosing || tagName === 'hr' || tagName === 'br') {
        return parseSelfClosing(tagName, attrs, trimmed, fullTag);
    }

    // Container tags
    return parseContainer(tagName, attrs, trimmed, fullTag);
}

/**
 * Parse XML attributes string into object
 */
function parseAttributes(attrsStr: string): Record<string, string> {
    const attrs: Record<string, string> = {};
    const regex = /([\w:-]+)\s*=\s*"([^"]*)"/g;
    let match;
    while ((match = regex.exec(attrsStr)) !== null) {
        attrs[match[1]] = unescapeXml(match[2]);
    }
    return attrs;
}

/**
 * Parse self-closing tags
 */
function parseSelfClosing(tagName: string, attrs: Record<string, string>, xhtml: string, fullTag: string): ParseResult {
    switch (tagName) {
        case 'hr':
            return { node: { type: 'thematicBreak' }, remaining: xhtml.slice(fullTag.length) };
        case 'br':
            return { node: { type: 'text', value: '\n' }, remaining: xhtml.slice(fullTag.length) };
        case 'ri:attachment':
            return {
                node: { type: 'image', url: attrs['ri:filename'] || '', alt: '' },
                remaining: xhtml.slice(fullTag.length),
            };
        case 'ri:page':
            return {
                node: { type: 'link', url: attrs['ri:content-title'] || '', children: [] },
                remaining: xhtml.slice(fullTag.length),
            };
        default:
            return { node: null, remaining: xhtml.slice(fullTag.length) };
    }
}

/**
 * Parse container tags with content
 */
function parseContainer(tagName: string, attrs: Record<string, string>, xhtml: string, openTag: string): ParseResult {
    const afterOpen = xhtml.slice(openTag.length);
    const contentResult = extractContent(afterOpen, tagName);

    if (!contentResult) {
        return { node: null, remaining: afterOpen };
    }

    const { content, closeTag } = contentResult;
    const remaining = afterOpen.slice(content.length + closeTag.length);

    const node = elementToNode(tagName, attrs, content);
    return { node, remaining };
}

/**
 * Extract content between opening and closing tags
 */
function extractContent(xhtml: string, tagName: string): { content: string; closeTag: string } | null {
    // Handle namespaced tags (ac:, ri:)
    const effectiveTag = tagName.includes(':') ? tagName : tagName;
    const closeTag = `</${effectiveTag}>`;
    let depth = 1;
    let pos = 0;

    while (pos < xhtml.length && depth > 0) {
        const nextOpen = xhtml.indexOf(`<${effectiveTag}`, pos);
        const nextClose = xhtml.indexOf(closeTag, pos);

        if (nextClose === -1) {
            // Try matching just the local name for namespaced elements
            const localName = effectiveTag.split(':').pop() || effectiveTag;
            const altClose = xhtml.indexOf(`</${localName}>`, pos);
            if (altClose === -1) return null;
            return { content: xhtml.slice(0, altClose), closeTag: xhtml.slice(altClose, altClose + localName.length + 3) };
        }

        if (nextOpen !== -1 && nextOpen < nextClose) {
            depth++;
            pos = nextOpen + 1;
        } else {
            depth--;
            if (depth === 0) {
                return { content: xhtml.slice(0, nextClose), closeTag };
            }
            pos = nextClose + closeTag.length;
        }
    }

    return null;
}

/**
 * Convert XHTML element to AST node
 */
function elementToNode(tagName: string, attrs: Record<string, string>, content: string): MarkdownNode | MarkdownNode[] | null {
    switch (tagName) {
        case 'h1':
        case 'h2':
        case 'h3':
        case 'h4':
        case 'h5':
        case 'h6':
            return {
                type: 'heading',
                depth: parseInt(tagName[1]) as 1 | 2 | 3 | 4 | 5 | 6,
                children: parseInlineContent(content),
            };

        case 'p':
            return {
                type: 'paragraph',
                children: parseInlineContent(content),
            };

        case 'strong':
        case 'b':
            return {
                type: 'strong',
                children: parseInlineContent(content),
            };

        case 'em':
        case 'i':
            return {
                type: 'emphasis',
                children: parseInlineContent(content),
            };

        case 's':
        case 'del':
        case 'strike':
            return {
                type: 'strikethrough',
                children: parseInlineContent(content),
            };

        case 'code':
            return {
                type: 'code',
                value: unescapeXml(content.trim()),
            };

        case 'a':
            return parseLink(attrs, content);

        case 'ac:image':
            return parseImage(content);

        case 'ac:link':
            return parseConfluenceLink(content);

        case 'ac:structured-macro':
            return parseMacro(attrs, content);

        case 'ul':
            return {
                type: 'list',
                ordered: false,
                children: parseListItems(content),
            };

        case 'ol':
            return {
                type: 'list',
                ordered: true,
                children: parseListItems(content),
            };

        case 'blockquote':
            return {
                type: 'blockquote',
                children: parseBlockContent(content),
            };

        case 'table':
            return parseTable(content);

        case 'tbody':
        case 'thead':
            return parseBlockContent(content);

        case 'tr':
            return parseTableRow(content);

        case 'th':
        case 'td':
            return parseTableCell(content, attrs);

        case 'li':
            return {
                type: 'listItem',
                checked: attrs['ac:checkbox'] === 'true' ? true : attrs['ac:checkbox'] === 'false' ? false : undefined,
                children: parseInlineContent(content),
            };

        case 'div':
        case 'span':
        case 'ac:rich-text-body':
            // These are container elements, return their children
            return parseBlockContent(content);

        case 'ac:plain-text-body':
        case 'ac:plain-text-link-body':
            // These contain CDATA, extract raw text
            const cdataMatch = content.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
            return { type: 'text', value: cdataMatch ? cdataMatch[1] : unescapeXml(content) };

        default:
            // For unknown elements, try to extract text content
            const textContent = extractTextContent(content);
            if (textContent.trim()) {
                return { type: 'text', value: textContent };
            }
            return null;
    }
}

/**
 * Parse inline content (text, strong, em, code, links, etc.)
 */
function parseInlineContent(content: string): MarkdownNode[] {
    const children: MarkdownNode[] = [];
    let remaining = content.trim();

    while (remaining.length > 0) {
        const result = parseNext(remaining);
        if (result.node) {
            if (Array.isArray(result.node)) {
                children.push(...result.node);
            } else {
                children.push(result.node);
            }
        }
        remaining = result.remaining;
    }

    return children;
}

/**
 * Parse block content (headings, paragraphs, lists, etc.)
 */
function parseBlockContent(content: string): MarkdownNode[] {
    const doc = parseConfluence(content);
    return doc.children;
}

/**
 * Parse list items
 */
function parseListItems(content: string): MarkdownNode[] {
    const items: MarkdownNode[] = [];
    let remaining = content.trim();

    while (remaining.length > 0) {
        const liMatch = remaining.match(/<li([^>]*)>([\s\S]*?)<\/li>/);
        if (!liMatch) break;

        const attrs = parseAttributes(liMatch[1]);
        const itemContent = liMatch[2];
        items.push({
            type: 'listItem',
            checked: attrs['ac:checkbox'] === 'true' ? true : attrs['ac:checkbox'] === 'false' ? false : undefined,
            children: parseInlineContent(itemContent),
        });
        remaining = remaining.slice(liMatch[0].length).trim();
    }

    return items;
}

/**
 * Parse a link element
 */
function parseLink(attrs: Record<string, string>, content: string): MarkdownNode {
    const href = attrs.href || '';
    const children = parseInlineContent(content);

    return {
        type: 'link',
        url: href,
        children: children.length > 0 ? children : [{ type: 'text', value: href }],
    };
}

/**
 * Parse Confluence-specific link (ac:link)
 */
function parseConfluenceLink(content: string): MarkdownNode {
    // Extract page title from ri:page
    const pageMatch = content.match(/<ri:page[^>]*ri:content-title="([^"]*)"/);
    const url = pageMatch ? pageMatch[1] : '';

    // Extract link text from plain-text-link-body
    const textMatch = content.match(/<ac:plain-text-link-body><!\[CDATA\[([\s\S]*?)\]\]><\/ac:plain-text-link-body>/);
    const text = textMatch ? textMatch[1] : url;

    return {
        type: 'link',
        url,
        children: [{ type: 'text', value: unescapeXml(text) }],
    };
}

/**
 * Parse Confluence image (ac:image)
 */
function parseImage(content: string): MarkdownNode {
    // External URL
    const urlMatch = content.match(/<url>([^<]*)<\/url>/);
    if (urlMatch) {
        const captionMatch = content.match(/<ac:caption>([^<]*)<\/ac:caption>/);
        return {
            type: 'image',
            url: urlMatch[1],
            alt: captionMatch ? unescapeXml(captionMatch[1]) : '',
        };
    }

    // Attachment
    const attachMatch = content.match(/<ri:attachment[^>]*ri:filename="([^"]*)"/);
    if (attachMatch) {
        const captionMatch = content.match(/<ac:caption>([^<]*)<\/ac:caption>/);
        return {
            type: 'image',
            url: attachMatch[1],
            alt: captionMatch ? unescapeXml(captionMatch[1]) : '',
        };
    }

    return { type: 'image', url: '', alt: '' };
}

/**
 * Parse Confluence macro
 */
function parseMacro(attrs: Record<string, string>, content: string): MarkdownNode | null {
    const macroName = attrs['ac:name'];

    switch (macroName) {
        case 'code':
            return parseCodeMacro(content);

        case 'info':
        case 'note':
        case 'warning':
        case 'tip':
            return parsePanelMacro(macroName, content);

        case 'expand':
            return parseExpandMacro(content);

        default:
            // Unknown macro, extract text content
            const text = extractTextContent(content);
            if (text.trim()) {
                return { type: 'paragraph', children: [{ type: 'text', value: text }] };
            }
            return null;
    }
}

/**
 * Parse code macro
 */
function parseCodeMacro(content: string): MarkdownNode {
    // Extract language
    const langMatch = content.match(/<ac:parameter[^>]*ac:name="language"[^>]*>([^<]*)<\/ac:parameter>/);
    const language = langMatch ? langMatch[1] : undefined;

    // Extract code from plain-text-body
    const codeMatch = content.match(/<ac:plain-text-body><!\[CDATA\[([\s\S]*?)\]\]><\/ac:plain-text-body>/);
    const value = codeMatch ? codeMatch[1] : '';

    return {
        type: 'codeBlock',
        language,
        value,
    };
}

/**
 * Parse panel macro (info, note, warning, tip)
 */
function parsePanelMacro(type: string, content: string): MarkdownNode {
    // Extract body content
    const bodyMatch = content.match(/<ac:rich-text-body>([\s\S]*?)<\/ac:rich-text-body>/);
    const bodyContent = bodyMatch ? bodyMatch[1] : content;

    return {
        type: 'paragraph',
        children: [{ type: 'text', value: `[${type.toUpperCase()}] ` }, ...parseInlineContent(bodyContent)],
    };
}

/**
 * Parse expand macro
 */
function parseExpandMacro(content: string): MarkdownNode {
    // Extract title
    const titleMatch = content.match(/<ac:parameter[^>]*ac:name="title"[^>]*>([^<]*)<\/ac:parameter>/);
    const title = titleMatch ? titleMatch[1] : 'Click to expand';

    // Extract body
    const bodyMatch = content.match(/<ac:rich-text-body>([\s\S]*?)<\/ac:rich-text-body>/);
    const bodyContent = bodyMatch ? bodyMatch[1] : '';

    return {
        type: 'paragraph',
        children: [{ type: 'text', value: `[EXPAND: ${title}]\n` }, ...parseInlineContent(bodyContent), { type: 'text', value: '\n[/EXPAND]' }],
    };
}

/**
 * Parse table
 */
function parseTable(content: string): MarkdownNode {
    // Extract tbody/thead
    const tbodyMatch = content.match(/<tbody>([\s\S]*?)<\/tbody>/) || content.match(/<thead>([\s\S]*?)<\/thead>/);
    const rowsContent = tbodyMatch ? tbodyMatch[1] : content;

    const rows: MarkdownNode[] = [];
    let remaining = rowsContent.trim();

    while (remaining.length > 0) {
        const trMatch = remaining.match(/<tr>([\s\S]*?)<\/tr>/);
        if (!trMatch) break;

        const rowContent = trMatch[1];
        const cells: MarkdownNode[] = [];
        let cellRemaining = rowContent.trim();

        // Check if first row has th elements (header)
        const isHeader = /<th[>\s]/.test(cellRemaining);

        while (cellRemaining.length > 0) {
            const cellMatch = cellRemaining.match(/<(th|td)([^>]*)>([\s\S]*?)<\/\1>/);
            if (!cellMatch) break;

            const cellAttrs = parseAttributes(cellMatch[2]);
            const cellContent = cellMatch[3];

            cells.push({
                type: 'tableCell',
                align: parseTextAlign(cellAttrs.style),
                children: parseInlineContent(cellContent),
            });

            cellRemaining = cellRemaining.slice(cellMatch[0].length).trim();
        }

        if (cells.length > 0) {
            rows.push({
                type: 'tableRow',
                isHeader,
                children: cells,
            });
        }

        remaining = remaining.slice(trMatch[0].length).trim();
    }

    return {
        type: 'table',
        children: rows,
    };
}

/**
 * Parse table row
 */
function parseTableRow(content: string): MarkdownNode {
    const cells: MarkdownNode[] = [];
    let remaining = content.trim();
    let isHeader = false;

    while (remaining.length > 0) {
        const cellMatch = remaining.match(/<(th|td)([^>]*)>([\s\S]*?)<\/\1>/);
        if (!cellMatch) break;

        if (cellMatch[1] === 'th') {
            isHeader = true;
        }

        const cellAttrs = parseAttributes(cellMatch[2]);
        const cellContent = cellMatch[3];

        cells.push({
            type: 'tableCell',
            align: parseTextAlign(cellAttrs.style),
            children: parseInlineContent(cellContent),
        });

        remaining = remaining.slice(cellMatch[0].length).trim();
    }

    return {
        type: 'tableRow',
        isHeader,
        children: cells,
    };
}

/**
 * Parse table cell
 */
function parseTableCell(content: string, attrs: Record<string, string>): MarkdownNode {
    return {
        type: 'tableCell',
        align: parseTextAlign(attrs.style),
        children: parseInlineContent(content),
    };
}

/**
 * Parse text alignment from style attribute
 */
function parseTextAlign(style?: string): 'left' | 'center' | 'right' | undefined {
    if (!style) return undefined;
    const match = style.match(/text-align:\s*(left|center|right)/);
    return match ? (match[1] as 'left' | 'center' | 'right') : undefined;
}

/**
 * Extract plain text content from XHTML
 */
function extractTextContent(xhtml: string): string {
    // Remove all tags and decode entities
    return unescapeXml(
        xhtml
            .replace(/<[^>]+>/g, '')
            .replace(/\s+/g, ' ')
            .trim(),
    );
}

export default parseConfluence;
