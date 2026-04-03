/**
 * Convert Markdown to Confluence Storage Format and vice versa
 */

import { convertNode } from './converters/index.js';
import { parse } from './parser.js';
import { parseConfluence } from './reverse/confluenceParser.js';
import { generateMarkdown } from './reverse/markdownGenerator.js';
import type { ConvertOptions, ReverseConvertOptions } from './types.js';

export { parse } from './parser.js';
export { parseConfluence } from './reverse/confluenceParser.js';
export { generateMarkdown } from './reverse/markdownGenerator.js';
export type { ConvertOptions, MarkdownNode, ReverseConvertOptions } from './types.js';

/**
 * Convert Markdown string to Confluence Storage Format (XHTML)
 */
export function markdownToConfluence(markdown: string, options: ConvertOptions = {}): string {
    const ast = parse(markdown);
    return convertNode(ast, options);
}

/**
 * Convert Confluence Storage Format (XHTML) to Markdown
 */
export function confluenceToMarkdown(xhtml: string, options: ReverseConvertOptions = {}): string {
    const ast = parseConfluence(xhtml);
    return generateMarkdown(ast, options);
}
