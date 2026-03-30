/**
 * Confluence to Markdown Conversion
 */

import { parseConfluence } from './confluenceParser.js';
import { generateMarkdown } from './markdownGenerator.js';
import type { ReverseConvertOptions, DocumentNode } from '../types.js';

export { parseConfluence } from './confluenceParser.js';
export { generateMarkdown } from './markdownGenerator.js';

/**
 * Convert Confluence Storage Format (XHTML) to Markdown
 *
 * @param xhtml - Confluence Storage Format XHTML content
 * @param options - Conversion options
 * @returns Markdown string
 */
export function confluenceToMarkdown(xhtml: string, options: ReverseConvertOptions = {}): string {
  const ast = parseConfluence(xhtml);
  return generateMarkdown(ast, options);
}

/**
 * Parse Confluence XHTML and return AST
 * Useful for inspection or custom processing
 */
export function parseConfluenceToAst(xhtml: string): DocumentNode {
  return parseConfluence(xhtml);
}

export default confluenceToMarkdown;
